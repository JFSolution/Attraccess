import { Resource, ResourceDeviceValue } from '@attraccess/database-entities';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { ResourceNotFoundException } from '../../../exceptions/resource.notFound.exception';
import type {
  DeviceValueAudience,
  DeviceValueRef,
  ResourceDeviceValueStore,
  ShownDeviceValue,
} from '../../../resources/device-values/resource-device-value-store.port';

@Injectable()
export class TypeOrmResourceDeviceValueStore implements ResourceDeviceValueStore {
  constructor(@InjectRepository(ResourceDeviceValue) private readonly values: Repository<ResourceDeviceValue>) {}

  ofResource(resourceId: number): Promise<ShownDeviceValue[]> {
    return this.values.find({
      select: { id: true, provider: true, deviceId: true, part: true, state: true, audience: true },
      where: { resourceId },
      order: { id: 'ASC' },
    });
  }

  save(
    resourceId: number,
    { provider, deviceId, part, state }: DeviceValueRef,
    audience: DeviceValueAudience | null,
  ): Promise<DeviceValueAudience | null> {
    const value = { resourceId, provider, deviceId, part, state };
    return this.values.manager.transaction(async (manager) => {
      // Two changes at the same time follow each other, and a resource deleted meanwhile gets no values.
      const resource = await manager.findOne(Resource, {
        select: { id: true },
        where: { id: resourceId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!resource) throw new ResourceNotFoundException(resourceId);
      const values = manager.getRepository(ResourceDeviceValue);
      const before = await values.findOneBy(value);
      if (audience === null) await values.delete(value);
      else if (before) await values.update({ id: before.id }, { audience });
      else await values.insert({ ...value, audience });
      return before?.audience ?? null;
    });
  }
}
