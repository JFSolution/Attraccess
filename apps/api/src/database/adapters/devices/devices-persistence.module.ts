import {
  DevicePicture,
  DevicePictureUpload,
  Flow,
  HttpDevice,
  MqttDevice,
  ResourceDeviceValue,
  ResourceFlowNode,
} from '@attraccess/database-entities';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HTTP_DEVICE_STORE } from '../../../devices/custom/http-device-store.port';
import { MQTT_DEVICE_STORE } from '../../../devices/custom/mqtt-device-store.port';
import { DESIRED_STATE_STORE } from '../../../devices/desired-state/desired-state-store.port';
import { DEVICE_TURN_LOCK } from '../../../devices/desired-state/device-turn-lock.port';
import { DEVICE_PICTURE_STORE } from '../../../devices/pictures/device-picture-store.port';
import { DEVICE_EVALUATION_LOCK } from '../../../devices/device-evaluation-lock.port';
import { DEVICE_FLOW_LOOKUP } from '../../../devices/directory/device-flow-lookup.port';
import { RESOURCE_DEVICE_VALUE_STORE } from '../../../resources/device-values/resource-device-value-store.port';
import { UnitOfWorkModule } from '../unit-of-work.module';
import { PostgresDeviceEvaluationLock } from './postgres-device-evaluation-lock';
import { PostgresDeviceTurnLock } from './postgres-device-turn-lock';
import { TypeOrmDesiredStateStore } from './typeorm-desired-state.store';
import { TypeOrmDeviceFlowLookup } from './typeorm-device-flow-lookup';
import { TypeOrmDevicePictureStore } from './typeorm-device-picture.store';
import { TypeOrmHttpDeviceStore } from './typeorm-http-device.store';
import { TypeOrmMqttDeviceStore } from './typeorm-mqtt-device.store';
import { TypeOrmResourceDeviceValueStore } from './typeorm-resource-device-value.store';

@Module({
  imports: [
    UnitOfWorkModule,
    TypeOrmModule.forFeature([
      ResourceFlowNode,
      Flow,
      HttpDevice,
      MqttDevice,
      DevicePicture,
      DevicePictureUpload,
      ResourceDeviceValue,
    ]),
  ],
  providers: [
    { provide: DEVICE_EVALUATION_LOCK, useClass: PostgresDeviceEvaluationLock },
    { provide: HTTP_DEVICE_STORE, useClass: TypeOrmHttpDeviceStore },
    { provide: MQTT_DEVICE_STORE, useClass: TypeOrmMqttDeviceStore },
    { provide: DEVICE_FLOW_LOOKUP, useClass: TypeOrmDeviceFlowLookup },
    { provide: DEVICE_PICTURE_STORE, useClass: TypeOrmDevicePictureStore },
    { provide: DESIRED_STATE_STORE, useClass: TypeOrmDesiredStateStore },
    { provide: DEVICE_TURN_LOCK, useClass: PostgresDeviceTurnLock },
    { provide: RESOURCE_DEVICE_VALUE_STORE, useClass: TypeOrmResourceDeviceValueStore },
  ],
  exports: [
    DEVICE_EVALUATION_LOCK,
    HTTP_DEVICE_STORE,
    MQTT_DEVICE_STORE,
    DEVICE_FLOW_LOOKUP,
    DEVICE_PICTURE_STORE,
    DESIRED_STATE_STORE,
    DEVICE_TURN_LOCK,
    RESOURCE_DEVICE_VALUE_STORE,
  ],
})
export class DevicesPersistenceModule {}
