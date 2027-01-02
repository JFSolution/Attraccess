// Managers choose for each device value who sees it on the resources whose flows use the device.
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { auditSubjectKeyId } from '../../audit/policies/administration';
import { AUDIT_RECORDER, type AuditActor, type AuditRecorder } from '../../audit/recorder/audit-event';
import { auditedLine } from '../audited-line';
import { DeviceLookupService } from '../directory/device-lookup.service';
import { partOf, stateOf } from '../model/device-model';
import {
  DEVICE_VALUE_AUDIENCE_STORE,
  type DeviceValueAudienceStore,
  type DeviceValueRef,
} from './device-value-audience-store.port';
import type { DeviceValueAudiencesDto, SaveDeviceValueAudienceDto } from './device-value-audiences.dto';

@Injectable()
export class DeviceValueAudiencesService {
  constructor(
    @Inject(DEVICE_VALUE_AUDIENCE_STORE) private readonly store: DeviceValueAudienceStore,
    private readonly lookup: DeviceLookupService,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  async all(): Promise<DeviceValueAudiencesDto> {
    return { audiences: (await this.store.all()).map(({ id: _id, ...value }) => value) };
  }

  async save(
    { audience: wanted, ...given }: SaveDeviceValueAudienceDto,
    actor: AuditActor,
  ): Promise<DeviceValueAudiencesDto> {
    const { provider, deviceId, part, state } = given;
    const { description } = await this.lookup.find({ provider, deviceId });
    // One that is gone can still be hidden.
    if (wanted !== 'nobody' && !(description && partOf(description, part) && stateOf(description, part, state)))
      throw new BadRequestException('There is no such device value.');
    const value: DeviceValueRef = { provider, deviceId, part, state };
    const before = (await this.store.save(value, wanted === 'nobody' ? null : wanted)) ?? 'nobody';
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
          valueAudience: wanted,
          previousValueAudience: before,
        },
      });
    }
    return this.all();
  }
}
