import { ResourceType } from '@attraccess/application-models';
import { Resource, ResourceDeviceValue } from '@attraccess/database-entities';
import type { DataSource } from 'typeorm';
import { ResourceNotFoundException } from '../../../exceptions/resource.notFound.exception';
import { closeTestDataSource, createTestDataSource } from '../../../test-utils/test-database';
import { TypeOrmResourceDeviceValueStore } from './typeorm-resource-device-value.store';

const battery = { provider: 'mqtt', deviceId: 'lock', part: 'main', state: 'battery' };

describe('TypeOrmResourceDeviceValueStore on real PostgreSQL', () => {
  let source: DataSource;
  let store: TypeOrmResourceDeviceValueStore;
  let door: Resource;

  beforeEach(async () => {
    source = await createTestDataSource();
    store = new TypeOrmResourceDeviceValueStore(source.getRepository(ResourceDeviceValue));
    door = await source.getRepository(Resource).save({ name: 'Door', type: ResourceType.Machine });
  });

  afterEach(() => closeTestDataSource(source));

  it('keeps one audience for each value of each resource and says what it was', async () => {
    const other = await source.getRepository(Resource).save({ name: 'Other', type: ResourceType.Machine });
    expect(await store.save(door.id, battery, 'managers')).toBeNull();
    expect(await store.save(door.id, battery, 'everyone')).toBe('managers');
    expect(await store.ofResource(door.id)).toEqual([expect.objectContaining({ ...battery, audience: 'everyone' })]);
    expect(await store.ofResource(other.id)).toEqual([]);
    expect(await store.save(door.id, battery, null)).toBe('everyone');
    expect(await store.ofResource(door.id)).toEqual([]);
  });

  it('takes two first choices at the same time', async () => {
    const before = await Promise.all([
      store.save(door.id, battery, 'everyone'),
      store.save(door.id, battery, 'allowed'),
    ]);
    expect(before.filter((audience) => audience === null)).toHaveLength(1);
    expect(await store.ofResource(door.id)).toHaveLength(1);
  });

  it('forgets the values with their resource and takes none for one that does not exist', async () => {
    await store.save(door.id, battery, 'everyone');
    await source.getRepository(Resource).delete(door.id);
    expect(await source.getRepository(ResourceDeviceValue).count()).toBe(0);
    await expect(store.save(door.id, battery, 'everyone')).rejects.toThrow(ResourceNotFoundException);
  });
});
