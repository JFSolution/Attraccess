import type { DeviceStateRef } from '@attraccess/plugins-backend-sdk';
import type { DeviceRef } from '../../devices/model/node-config';

/** `allowed`: who may use the resource, or does so now. `managers`: who may update resources. */
export const DEVICE_VALUE_AUDIENCES = ['everyone', 'allowed', 'managers'] as const;
export type DeviceValueAudience = (typeof DEVICE_VALUE_AUDIENCES)[number];

export type DeviceValueRef = DeviceRef & DeviceStateRef;
export type ShownDeviceValue = DeviceValueRef & { id: number; audience: DeviceValueAudience };

export interface ResourceDeviceValueStore {
  /** The values a resource shows, oldest first. */
  ofResource(resourceId: number): Promise<ShownDeviceValue[]>;
  /** Null takes the value off the page. Returns who saw it before. */
  save(
    resourceId: number,
    value: DeviceValueRef,
    audience: DeviceValueAudience | null,
  ): Promise<DeviceValueAudience | null>;
}

export const RESOURCE_DEVICE_VALUE_STORE = Symbol.for('attraccess.resources.device-value-store');
