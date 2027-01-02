import { Auth, type AuthenticatedRequest } from '@attraccess/plugins-backend-sdk';
import { Body, Controller, Get, Param, ParseIntPipe, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { auditActorOf } from '../../audit/recorder/audit-event';
import { ResourceListVisible } from '../visibility/resource-list-visible.interceptor';
import {
  DeviceValueAudiencesDto,
  ResourceDeviceValuesDto,
  SaveDeviceValueAudienceDto,
} from './resource-device-values.dto';
import { ResourceDeviceValuesService } from './resource-device-values.service';

const NO_RESOURCE = { status: 404, description: 'There is no such resource, or it is hidden' } as const;

@ApiTags('Resources')
@ResourceListVisible()
@Controller('resources/:resourceId/device-values')
export class ResourceDeviceValuesController {
  constructor(private readonly values: ResourceDeviceValuesService) {}

  @Get()
  @Auth()
  @ApiOperation({
    summary: 'The device values of the resource that the signed-in user may see',
    description: 'A page that shows the values repeats the request at least every 20 seconds.',
    operationId: 'resourceDeviceValuesGetAll',
  })
  @ApiParam({ name: 'resourceId', type: Number })
  @ApiResponse({ status: 200, type: ResourceDeviceValuesDto })
  @ApiResponse(NO_RESOURCE)
  getAll(
    @Param('resourceId', ParseIntPipe) resourceId: number,
    @Req() req: AuthenticatedRequest,
  ): Promise<ResourceDeviceValuesDto> {
    return this.values.visibleTo(req.user, resourceId);
  }

  @Get('audiences')
  @Auth('resources.update')
  @ApiOperation({
    summary: 'Who sees which device value on the resource',
    description: 'A value that is not listed is not shown there.',
    operationId: 'resourceDeviceValuesGetAudiences',
  })
  @ApiParam({ name: 'resourceId', type: Number })
  @ApiResponse({ status: 200, type: DeviceValueAudiencesDto })
  @ApiResponse(NO_RESOURCE)
  getAudiences(@Param('resourceId', ParseIntPipe) resourceId: number): Promise<DeviceValueAudiencesDto> {
    return this.values.audiences(resourceId);
  }

  @Put('audiences')
  @Auth('resources.update')
  @ApiOperation({
    summary: 'Choose who sees one device value on the resource',
    operationId: 'resourceDeviceValuesSaveAudience',
  })
  @ApiParam({ name: 'resourceId', type: Number })
  @ApiResponse({ status: 200, type: DeviceValueAudiencesDto })
  @ApiResponse({ status: 400, description: 'There is no such device value' })
  @ApiResponse(NO_RESOURCE)
  saveAudience(
    @Param('resourceId', ParseIntPipe) resourceId: number,
    @Body() body: SaveDeviceValueAudienceDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<DeviceValueAudiencesDto> {
    return this.values.save(resourceId, body, auditActorOf(req.user));
  }
}
