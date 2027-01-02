import type { TFunction } from '@attraccess/plugins-frontend-ui';
import { deviceName } from '../../shared/deviceName';
import type { ValueRow } from './valueRows';

/** The name of the device of a row. One that cannot be asked now is not called deleted. */
export function rowDeviceName({ device, missing }: ValueRow, tShared: TFunction): string {
  if (device) return deviceName(device, tShared);
  return tShared(missing === 'unreadable' ? 'unknownDevice' : 'deletedDevice');
}
