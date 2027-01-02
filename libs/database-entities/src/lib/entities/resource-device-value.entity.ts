import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resource } from './resource.entity';

/** `allowed`: who may use the resource. `managers`: who may update resources. */
export type DeviceValueAudience = 'everyone' | 'allowed' | 'managers';

/** One device value that is shown on the page of a resource, and to whom. No row: it is not shown there. */
@Entity({ name: 'resource_device_value' })
@Index('IDX_resource_device_value_value', ['resourceId', 'provider', 'deviceId', 'part', 'state'], { unique: true })
export class ResourceDeviceValue {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_resource_device_value' })
  id!: number;

  @Column({ type: 'integer' })
  resourceId!: number;

  @ManyToOne(() => Resource, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'resourceId', foreignKeyConstraintName: 'FK_resource_device_value_resource' })
  resource?: Resource;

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
