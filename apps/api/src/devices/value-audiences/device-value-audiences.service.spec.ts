import { BadRequestException } from '@nestjs/common';
import type { AuditActor } from '../../audit/recorder/audit-event';
import { DeviceLookupService } from '../directory/device-lookup.service';
import { DeviceProviderRegistry } from '../provider-registry.service';
import { FakeDeviceProvider } from '../testing/fake-device-provider.test-fixture';
import { InMemoryDeviceValueAudienceStore } from './device-value-audience-store.test-fixture';
import { DeviceValueAudiencesService } from './device-value-audiences.service';

const actor = { id: 1 } as unknown as AuditActor;
const power = { provider: 'fake', deviceId: 'plug', part: 'main', state: 'power' };

describe('who sees the values of devices', () => {
  const record = jest.fn();
  let store: InMemoryDeviceValueAudienceStore;
  let service: DeviceValueAudiencesService;

  beforeEach(() => {
    jest.clearAllMocks();
    const registry = new DeviceProviderRegistry();
    registry.register('fake', new FakeDeviceProvider()).setReady(true);
    store = new InMemoryDeviceValueAudienceStore();
    service = new DeviceValueAudiencesService(store, new DeviceLookupService(registry), { record });
  });

  it('writes a changed audience to the audit log, and an unchanged one not', async () => {
    const saved = { audiences: [{ ...power, audience: 'everyone' }] };
    expect(await service.save({ ...power, audience: 'everyone' }, actor)).toEqual(saved);
    expect(await service.save({ ...power, audience: 'everyone' }, actor)).toEqual(saved);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'device.value_audience_updated',
        details: expect.objectContaining({
          deviceName: 'Laser plug',
          stateKey: 'power',
          valueAudience: 'everyone',
          previousValueAudience: 'nobody',
        }),
      }),
    );
  });

  it('refuses a value the device does not have, but hides one that is gone', async () => {
    const gone = { ...power, state: 'nothing' };
    await expect(service.save({ ...gone, audience: 'everyone' }, actor)).rejects.toThrow(BadRequestException);
    await store.save(gone, 'everyone');
    expect(await service.save({ ...gone, audience: 'nobody' }, actor)).toEqual({ audiences: [] });
  });
});
