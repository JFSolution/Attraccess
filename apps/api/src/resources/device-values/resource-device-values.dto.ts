import { ApiProperty } from '@nestjs/swagger';
import { DeviceValueDto } from '../../devices/directory/device-model.dto';
import type { DeviceValueAudience } from '../../devices/value-audiences/device-value-audience-store.port';
import { AUDIENCE_PROPERTY } from '../../devices/value-audiences/device-value-audiences.dto';

export class ResourceDeviceValueDto extends DeviceValueDto {
  @ApiProperty({ description: 'Identifies the value' })
  id!: number;

  @ApiProperty({ description: 'The name of the device it comes from' })
  deviceName!: string;

  @ApiProperty(AUDIENCE_PROPERTY)
  audience!: DeviceValueAudience;
}

export class ResourceDeviceValuesDto {
  @ApiProperty({ type: ResourceDeviceValueDto, isArray: true })
  values!: ResourceDeviceValueDto[];
}
