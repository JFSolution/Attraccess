import { deviceReading, unavailableReading, type AuthenticatedUser } from '@attraccess/plugins-backend-sdk';
import { BadRequestException } from '@nestjs/common';
import type { AuditActor } from '../../audit/recorder/audit-event';
import { DeviceLookupService } from '../../devices/directory/device-lookup.service';
import { DevicePresenterService } from '../../devices/directory/device-presenter.service';
import { DeviceViewService } from '../../devices/directory/device-view.service';
import { DeviceWatchService } from '../../devices/device-watch.service';
import { testPictures } from '../../devices/pictures/device-picture.test-fixture';
import { DeviceProviderRegistry } from '../../devices/provider-registry.service';
import { FakeDeviceProvider, plugDescription } from '../../devices/testing/fake-device-provider.test-fixture';
import type { ResourceUsageService } from '../usage/sessions/resource-usage.service';
import type {
  DeviceValueAudience,
  ResourceDeviceValueStore,
  ShownDeviceValue,
} from './resource-device-value-store.port';
import { ResourceDeviceValuesService } from './resource-device-values.service';

const person = (id: number, ...permissions: string[]) =>
  ({ id, effectivePermissions: new Set(permissions) }) as unknown as AuthenticatedUser;
const manager = person(1, 'resources.read', 'resources.update');
const member = person(2, 'resources.read');
const stranger = person(3, 'resources.read');
const guest = person(4, 'resources.read');
const accessManager = person(5, 'resources.access.manage');
const actor = { id: 1 } as unknown as AuditActor;

describe('the device values of a resource', () => {
  let provider: FakeDeviceProvider;
  let watch: DeviceWatchService;
  let view: DeviceViewService;
  let rows: ShownDeviceValue[];
  let service: ResourceDeviceValuesService;
  const record = jest.fn();
  const canControl = jest.fn(async (_resourceId: number, user: { id: number }) => user.id === member.id);

  const store: ResourceDeviceValueStore = {
    ofResource: async () => rows,
    save: async (_resourceId, value, audience) => {
      const known = rows.find(({ deviceId, state }) => deviceId === value.deviceId && state === value.state);
      rows = rows.filter((row) => row !== known);
      if (audience) rows.push({ id: known?.id ?? rows.length + 1, ...value, audience });
      return known?.audience ?? null;
    },
  };
  const show = (state: string, audience: DeviceValueAudience, deviceId = 'plug') =>
    rows.push({ id: rows.length + 1, provider: 'fake', deviceId, part: 'main', state, audience });
  const seenBy = async (user: AuthenticatedUser) =>
    (await service.visibleTo(user, 7)).values.map(({ state }) => state).sort();

  beforeEach(() => {
    jest.clearAllMocks();
    rows = [];
    const registry = new DeviceProviderRegistry();
    watch = new DeviceWatchService(registry);
    view = new DeviceViewService(watch);
    provider = new FakeDeviceProvider();
    registry.register('fake', provider).setReady(true);
    const lookup = new DeviceLookupService(registry);
    const usage = {
      canControllResource: canControl,
      // The guest uses the resource under supervision.
      getActiveSession: async () => ({ userId: guest.id }),
    } as unknown as ResourceUsageService;
    const presenter = new DevicePresenterService(lookup, watch, view, testPictures(registry).service);
    service = new ResourceDeviceValuesService(store, usage, lookup, view, presenter, { record });
  });

  afterEach(() => {
    view.onModuleDestroy();
    watch.onModuleDestroy();
  });

  it('gives everybody only the values meant for them', async () => {
    show('on', 'everyone');
    show('power', 'allowed');
    show('energy', 'managers');
    expect(await seenBy(manager)).toEqual(['energy', 'on', 'power']);
    expect(await seenBy(member)).toEqual(['on', 'power']);
    expect(await seenBy(guest)).toEqual(['on', 'power']);
    expect(await seenBy(accessManager)).toEqual(['on', 'power']);
    expect(await seenBy(stranger)).toEqual(['on']);
  });

  it('shows nothing that was not chosen, and observes only what the person may see', async () => {
    show('energy', 'managers');
    expect(await seenBy(member)).toEqual([]);
    expect(view.open).toBe(0);
    expect(canControl).not.toHaveBeenCalled();
    expect(await seenBy(manager)).toEqual(['energy']);
    expect(view.open).toBe(1);
  });

  it('tells only managers why a value is missing', async () => {
    show('power', 'everyone');
    const known = deviceReading(12, { unit: 'W', observedAt: '2027-01-01T10:00:00.000Z' });
    jest
      .spyOn(view, 'reading')
      .mockReturnValue(unavailableReading('No answer from http://10.0.0.5', known, { unit: 'W' }));
    const [forMember] = (await service.visibleTo(member, 7)).values;
    expect(forMember).toMatchObject({
      deviceName: 'Laser plug',
      reading: { available: false, value: null, reason: null, lastKnown: { value: 12 } },
    });
    expect(JSON.stringify(forMember)).not.toContain('10.0.0.5');
    const [forManager] = (await service.visibleTo(manager, 7)).values;
    expect(forManager.reading.reason).toBe('No answer from http://10.0.0.5');
  });

  it('leaves out a device that is gone and keeps the others', async () => {
    provider.devices.set('lamp', { ...plugDescription('lamp'), name: 'Lamp' });
    show('power', 'everyone', 'gone');
    show('power', 'everyone', 'lamp');
    expect((await service.visibleTo(stranger, 7)).values.map(({ deviceName }) => deviceName)).toEqual(['Lamp']);
  });

  it('leaves out a replaced device while its replacement is there', async () => {
    provider.devices.set('plug', { ...plugDescription(), replacedBy: { provider: 'fake', deviceId: 'successor' } });
    show('power', 'everyone');
    expect(await seenBy(stranger)).toEqual(['power']);
    provider.devices.set('successor', plugDescription('successor'));
    expect(await seenBy(stranger)).toEqual([]);
  });

  it('writes a changed audience to the audit log, and an unchanged one not', async () => {
    const value = { provider: 'fake', deviceId: 'plug', part: 'main', state: 'power' };
    expect(await service.save(7, { ...value, audience: 'everyone' }, actor)).toEqual({
      audiences: [{ ...value, audience: 'everyone' }],
    });
    await service.save(7, { ...value, audience: 'everyone' }, actor);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'device.value_audience_updated',
        details: expect.objectContaining({
          deviceName: 'Laser plug',
          stateKey: 'power',
          resourceId: 7,
          valueAudience: 'everyone',
          previousValueAudience: 'nobody',
        }),
      }),
    );
  });

  it('refuses a value the device does not have, but takes one off that is gone', async () => {
    const value = { provider: 'fake', deviceId: 'plug', part: 'main', state: 'nothing' };
    await expect(service.save(7, { ...value, audience: 'everyone' }, actor)).rejects.toThrow(BadRequestException);
    show('nothing', 'everyone');
    expect(await service.save(7, { ...value, audience: 'nobody' }, actor)).toEqual({ audiences: [] });
  });
});
