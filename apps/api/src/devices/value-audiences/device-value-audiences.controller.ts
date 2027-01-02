import { Auth, type AuthenticatedRequest } from '@attraccess/plugins-backend-sdk';
import { Body, Controller, Get, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { auditActorOf } from '../../audit/recorder/audit-event';
import { DeviceValueAudiencesDto, SaveDeviceValueAudienceDto } from './device-value-audiences.dto';
import { DeviceValueAudiencesService } from './device-value-audiences.service';

@ApiTags('Devices')
@Controller('devices/value-audiences')
@Auth('resources.update')
export class DeviceValueAudiencesController {
  constructor(private readonly audiences: DeviceValueAudiencesService) {}

  @Get()
  @ApiOperation({
    summary: 'Who sees which device value on the resources whose flows use the device',
    description: 'A value that is not listed is not shown there.',
    operationId: 'devicesGetValueAudiences',
  })
  @ApiResponse({ status: 200, type: DeviceValueAudiencesDto })
  getAll(): Promise<DeviceValueAudiencesDto> {
    return this.audiences.all();
  }

  @Put()
  @ApiOperation({
    summary: 'Choose who sees one device value on the resources whose flows use the device',
    operationId: 'devicesSaveValueAudience',
  })
  @ApiResponse({ status: 200, type: DeviceValueAudiencesDto })
  @ApiResponse({ status: 400, description: 'There is no such device value' })
  save(@Body() body: SaveDeviceValueAudienceDto, @Req() req: AuthenticatedRequest): Promise<DeviceValueAudiencesDto> {
    return this.audiences.save(body, auditActorOf(req.user));
  }
}
