import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** `allowed`: who may use a resource that uses the device. `managers`: who may update resources. */
export type DeviceValueAudience = 'everyone' | 'allowed' | 'managers';

/** Who sees one device value on the resources whose flows use the device. No row: it is not shown there. */
@Entity({ name: 'device_value_audience' })
@Index('IDX_device_value_audience_value', ['provider', 'deviceId', 'part', 'state'], { unique: true })
export class DeviceValueAudienceChoice {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_device_value_audience' })
  id!: number;

  @Column({ type: 'text' })
  provider!: string;

  @Column({ type: 'text' })
  deviceId!: string;

  @Column({ type: 'text' })
  part!: string;

  @Column({ type: 'text' })
  state!: string;

  @Column({ type: 'text' })
  audience!: DeviceValueAudience;
}
