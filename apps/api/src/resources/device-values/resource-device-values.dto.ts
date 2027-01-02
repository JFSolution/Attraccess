import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { DeviceValueDto } from '../../devices/directory/device-model.dto';
import { DEVICE_VALUE_AUDIENCES, type DeviceValueAudience } from './resource-device-value-store.port';

export const DEVICE_VALUE_VISIBILITIES = ['nobody', ...DEVICE_VALUE_AUDIENCES] as const;
export type DeviceValueVisibility = (typeof DEVICE_VALUE_VISIBILITIES)[number];

const AUDIENCE = {
  enum: DEVICE_VALUE_AUDIENCES,
  enumName: 'DeviceValueAudience',
  description:
    '`everyone`: who sees the resource. `allowed`: who may use it, or does so now. `managers`: who may update resources',
} as const;

export class ResourceDeviceValueDto extends DeviceValueDto {
  @ApiProperty({ description: 'Identifies the value on this resource' })
  id!: number;

  @ApiProperty({ description: 'The name of the device it comes from' })
  deviceName!: string;

  @ApiProperty(AUDIENCE)
  audience!: DeviceValueAudience;
}

export class ResourceDeviceValuesDto {
  @ApiProperty({ type: ResourceDeviceValueDto, isArray: true })
  values!: ResourceDeviceValueDto[];
}

/** Which value of which device, as the device list names them. */
class DeviceValueRefDto {
  @ApiProperty({ example: 'mqtt' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  provider!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  deviceId!: string;

  @ApiProperty({ example: 'main' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  part!: string;

  @ApiProperty({ example: 'battery' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  state!: string;
}

export class DeviceValueAudienceDto extends DeviceValueRefDto {
  @ApiProperty(AUDIENCE)
  audience!: DeviceValueAudience;
}

export class DeviceValueAudiencesDto {
  @ApiProperty({ type: DeviceValueAudienceDto, isArray: true })
  audiences!: DeviceValueAudienceDto[];
}

export class SaveDeviceValueAudienceDto extends DeviceValueRefDto {
  @ApiProperty({
    enum: DEVICE_VALUE_VISIBILITIES,
    enumName: 'DeviceValueVisibility',
    description: 'As `DeviceValueAudience`; `nobody` takes the value off the page of the resource',
  })
  @IsIn(DEVICE_VALUE_VISIBILITIES)
  audience!: DeviceValueVisibility;
}
