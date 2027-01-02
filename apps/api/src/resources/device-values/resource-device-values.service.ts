// The device values on the page of a resource: managers choose for each who sees it, everybody gets only theirs.
import type { AuthenticatedUser, DeviceDescription, DeviceReading } from '@attraccess/plugins-backend-sdk';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { auditSubjectKeyId } from '../../audit/policies/administration';
import { AUDIT_RECORDER, type AuditActor, type AuditRecorder } from '../../audit/recorder/audit-event';
import { auditedLine } from '../../devices/audited-line';
import { DeviceLookupService } from '../../devices/directory/device-lookup.service';
import { DevicePresenterService } from '../../devices/directory/device-presenter.service';
import { DeviceViewService } from '../../devices/directory/device-view.service';
import { partOf, stateOf } from '../../devices/model/device-model';
import type { DeviceRef } from '../../devices/model/node-config';
import { ResourceUsageService } from '../usage/sessions/resource-usage.service';
import { isResourceManager } from '../visibility/is-resource-manager';
import {
  RESOURCE_DEVICE_VALUE_STORE,
  type DeviceValueAudience,
  type DeviceValueRef,
  type ResourceDeviceValueStore,
  type ShownDeviceValue,
} from './resource-device-value-store.port';
import type {
  DeviceValueAudiencesDto,
  ResourceDeviceValueDto,
  ResourceDeviceValuesDto,
  SaveDeviceValueAudienceDto,
} from './resource-device-values.dto';

const isManager = (user: AuthenticatedUser) => user.effectivePermissions?.has('resources.update') === true;

/** Why a value is missing can be a sentence for administrators, with addresses in it. */
const withoutReason = (reading: DeviceReading): DeviceReading => ({ ...reading, reason: null, quality: null });

/** The values of each device together, devices in the order they were first chosen. */
function byDevice(values: readonly ShownDeviceValue[]): { device: DeviceRef; values: ShownDeviceValue[] }[] {
  const devices = new Map<string, { device: DeviceRef; values: ShownDeviceValue[] }>();
  for (const value of values) {
    const { provider, deviceId } = value;
    const key = JSON.stringify([provider, deviceId]);
    const entry = devices.get(key) ?? { device: { provider, deviceId }, values: [] };
    entry.values.push(value);
    devices.set(key, entry);
  }
  return [...devices.values()];
}

@Injectable()
export class ResourceDeviceValuesService {
  constructor(
    @Inject(RESOURCE_DEVICE_VALUE_STORE) private readonly store: ResourceDeviceValueStore,
    private readonly usage: ResourceUsageService,
    private readonly lookup: DeviceLookupService,
    private readonly view: DeviceViewService,
    private readonly present: DevicePresenterService,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  /** What this person may see. A value whose device is gone or replaced is left out. */
  async visibleTo(user: AuthenticatedUser, resourceId: number): Promise<ResourceDeviceValuesDto> {
    const chosen = await this.store.ofResource(resourceId);
    const audiences = await this.audiencesOf(user, resourceId, chosen);
    const devices = await Promise.all(
      byDevice(chosen.filter(({ audience }) => audiences.has(audience))).map(async (entry) => ({
        ...entry,
        description: await this.described(entry.device),
      })),
    );
    // Nobody waits for, or keeps awake, a device of which they see nothing.
    await this.view.look(
      devices
        .filter(({ description }) => description)
        .map(({ device, values }) => ({ ...device, focus: values.map(({ part, state }) => ({ part, state })) })),
    );
    return {
      values: devices.flatMap(({ device, description, values }) => {
        if (!description) return [];
        return this.present.values(device, description).flatMap((value): ResourceDeviceValueDto[] => {
          const shown = values.find(({ part, state }) => part === value.part && state === value.state);
          if (!shown) return [];
          const reading = isManager(user) ? value.reading : withoutReason(value.reading);
          return [{ ...value, reading, id: shown.id, deviceName: description.name, audience: shown.audience }];
        });
      }),
    };
  }

  async audiences(resourceId: number): Promise<DeviceValueAudiencesDto> {
    return { audiences: (await this.store.ofResource(resourceId)).map(({ id: _id, ...value }) => value) };
  }

  async save(
    resourceId: number,
    { audience: wanted, ...given }: SaveDeviceValueAudienceDto,
    actor: AuditActor,
  ): Promise<DeviceValueAudiencesDto> {
    const { provider, deviceId, part, state } = given;
    const { description } = await this.lookup.find({ provider, deviceId });
    // One that is gone can still be taken off the page.
    if (wanted !== 'nobody' && !(description && partOf(description, part) && stateOf(description, part, state)))
      throw new BadRequestException('There is no such device value.');
    const value: DeviceValueRef = { provider, deviceId, part, state };
    const before = (await this.store.save(resourceId, value, wanted === 'nobody' ? null : wanted)) ?? 'nobody';
    if (before !== wanted) {
      await this.audit.record({
        domain: 'administration',
        action: 'device.value_audience_updated',
        actor,
        subject: { type: 'device', id: auditSubjectKeyId(`${provider}/${deviceId}`) },
        details: {
          provider: auditedLine(provider),
          deviceId: auditedLine(deviceId),
          deviceName: auditedLine(description?.name ?? deviceId),
          partKey: auditedLine(part),
          stateKey: auditedLine(state),
          resourceId,
          valueAudience: wanted,
          previousValueAudience: before,
        },
      });
    }
    return this.audiences(resourceId);
  }

  private async audiencesOf(
    user: AuthenticatedUser,
    resourceId: number,
    chosen: readonly ShownDeviceValue[],
  ): Promise<ReadonlySet<DeviceValueAudience>> {
    if (isManager(user)) return new Set<DeviceValueAudience>(['everyone', 'allowed', 'managers']);
    const isAsked = chosen.some(({ audience }) => audience === 'allowed');
    return new Set<DeviceValueAudience>(
      isAsked && (await this.isAllowed(user, resourceId)) ? ['everyone', 'allowed'] : ['everyone'],
    );
  }

  /** Null for a device that is gone or that the device list leaves out because another one stands for it. */
  private async described(device: DeviceRef): Promise<DeviceDescription | null> {
    const { description } = await this.lookup.find(device);
    return description && !(await this.lookup.isReplaced(description)) ? description : null;
  }

  /** Under supervision people use a resource they may not use alone. */
  private async isAllowed(user: AuthenticatedUser, resourceId: number): Promise<boolean> {
    if (isResourceManager(user) || (await this.usage.canControllResource(resourceId, user))) return true;
    return (await this.usage.getActiveSession(resourceId, undefined, user.id))?.userId === user.id;
  }
}
