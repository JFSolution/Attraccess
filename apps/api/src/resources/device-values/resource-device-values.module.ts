import { Module } from '@nestjs/common';
import { DevicesModule } from '../../devices/devices.module';
import { ResourceUsageModule } from '../usage/resourceUsage.module';
import { ResourceListVisibilityModule } from '../visibility/resource-list-visibility.module';
import { ResourceDeviceValuesController } from './resource-device-values.controller';
import { ResourceDeviceValuesService } from './resource-device-values.service';

/** Above devices and usage: who may see a value depends on who may use the resource. */
@Module({
  imports: [DevicesModule, ResourceUsageModule, ResourceListVisibilityModule],
  controllers: [ResourceDeviceValuesController],
  providers: [ResourceDeviceValuesService],
})
export class ResourceDeviceValuesModule {}
