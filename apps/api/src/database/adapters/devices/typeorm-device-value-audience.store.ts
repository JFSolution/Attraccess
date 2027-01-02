import { DeviceValueAudienceChoice } from '@attraccess/database-entities';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { DeviceRef } from '../../../devices/model/node-config';
import type {
  DeviceValueAudience,
  DeviceValueAudienceStore,
  DeviceValueRef,
  ShownDeviceValue,
} from '../../../devices/value-audiences/device-value-audience-store.port';

@Injectable()
export class TypeOrmDeviceValueAudienceStore implements DeviceValueAudienceStore {
  constructor(
    @InjectRepository(DeviceValueAudienceChoice) private readonly choices: Repository<DeviceValueAudienceChoice>,
  ) {}

  all(): Promise<ShownDeviceValue[]> {
    return this.choices.find({ order: { id: 'ASC' } });
  }

  save(
    { provider, deviceId, part, state }: DeviceValueRef,
    audience: DeviceValueAudience | null,
  ): Promise<DeviceValueAudience | null> {
    const value = { provider, deviceId, part, state };
    return this.choices.manager.transaction(async (manager) => {
      const choices = manager.getRepository(DeviceValueAudienceChoice);
      const before = await choices.findOne({ where: value, lock: { mode: 'pessimistic_write' } });
      if (audience === null) await choices.delete(value);
      else await choices.upsert({ ...value, audience }, ['provider', 'deviceId', 'part', 'state']);
      return before?.audience ?? null;
    });
  }

  async forget({ provider, deviceId }: DeviceRef): Promise<void> {
    await this.choices.delete({ provider, deviceId });
  }
}
