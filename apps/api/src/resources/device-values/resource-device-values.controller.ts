import { Auth, type AuthenticatedRequest } from '@attraccess/plugins-backend-sdk';
import { Controller, Get, Param, ParseIntPipe, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ResourceListVisible } from '../visibility/resource-list-visible.interceptor';
import { ResourceDeviceValuesDto } from './resource-device-values.dto';
import { ResourceDeviceValuesService } from './resource-device-values.service';

@ApiTags('Resources')
@ResourceListVisible()
@Controller('resources/:resourceId/device-values')
export class ResourceDeviceValuesController {
  constructor(private readonly values: ResourceDeviceValuesService) {}

  @Get()
  @Auth()
  @ApiOperation({
    summary: 'The device values of the resource that the signed-in user may see',
    description:
      'Of the devices in its flows, the values chosen for the user. A page that shows the values repeats the request at least every 20 seconds.',
    operationId: 'resourceDeviceValuesGetAll',
  })
  @ApiParam({ name: 'resourceId', type: Number })
  @ApiResponse({ status: 200, type: ResourceDeviceValuesDto })
  @ApiResponse({ status: 404, description: 'The resource is hidden from the user' })
  getAll(
    @Param('resourceId', ParseIntPipe) resourceId: number,
    @Req() req: AuthenticatedRequest,
  ): Promise<ResourceDeviceValuesDto> {
    return this.values.visibleTo(req.user, resourceId);
  }
}
