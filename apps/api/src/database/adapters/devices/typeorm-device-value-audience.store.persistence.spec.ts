import { DeviceValueAudienceChoice } from '@attraccess/database-entities';
import type { DataSource } from 'typeorm';
import { closeTestDataSource, createTestDataSource } from '../../../test-utils/test-database';
import { TypeOrmDeviceValueAudienceStore } from './typeorm-device-value-audience.store';

const battery = { provider: 'mqtt', deviceId: 'lock', part: 'main', state: 'battery' };

describe('TypeOrmDeviceValueAudienceStore on real PostgreSQL', () => {
  let source: DataSource;
  let store: TypeOrmDeviceValueAudienceStore;

  beforeEach(async () => {
    source = await createTestDataSource();
    store = new TypeOrmDeviceValueAudienceStore(source.getRepository(DeviceValueAudienceChoice));
  });

  afterEach(() => closeTestDataSource(source));

  it('keeps one audience for each value and says what it was', async () => {
    expect(await store.save(battery, 'managers')).toBeNull();
    expect(await store.save(battery, 'everyone')).toBe('managers');
    expect(await store.all()).toEqual([expect.objectContaining({ ...battery, audience: 'everyone' })]);
    expect(await store.save(battery, null)).toBe('everyone');
    expect(await store.all()).toEqual([]);
  });

  it('takes two first choices at the same time', async () => {
    await Promise.all([store.save(battery, 'everyone'), store.save(battery, 'allowed')]);
    expect(await store.all()).toHaveLength(1);
  });

  it('forgets the values of one device only', async () => {
    await store.save(battery, 'everyone');
    await store.save({ ...battery, deviceId: 'other' }, 'everyone');
    await store.forget({ provider: 'mqtt', deviceId: 'lock' });
    expect((await store.all()).map(({ deviceId }) => deviceId)).toEqual(['other']);
  });
});
