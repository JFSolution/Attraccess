import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { DEVICE_VALUE_AUDIENCES, type DeviceValueAudience } from './device-value-audience-store.port';

export const DEVICE_VALUE_VISIBILITIES = ['nobody', ...DEVICE_VALUE_AUDIENCES] as const;
export type DeviceValueVisibility = (typeof DEVICE_VALUE_VISIBILITIES)[number];

export const AUDIENCE_PROPERTY = {
  enum: DEVICE_VALUE_AUDIENCES,
  enumName: 'DeviceValueAudience',
  description:
    '`everyone`: who sees the resource. `allowed`: who may use it, or does so now. `managers`: who may update resources',
} as const;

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
  @ApiProperty(AUDIENCE_PROPERTY)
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
    description: 'As `DeviceValueAudience`; `nobody` hides the value',
  })
  @IsIn(DEVICE_VALUE_VISIBILITIES)
  audience!: DeviceValueVisibility;
}
