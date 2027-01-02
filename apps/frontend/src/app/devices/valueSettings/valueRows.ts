import {
  DeviceMissingReason,
  DeviceValueVisibility,
  type DeviceListItemDto,
  type DeviceValueAudienceDto,
  type DeviceValueDto,
} from '@attraccess/react-query-client';

/** A device with the values it has now: as in the device list, or from its own page. */
export type DeviceWithValues = Pick<DeviceListItemDto, 'provider' | 'id' | 'name' | 'missing' | 'picture' | 'values'>;

/** One device value with who sees it. `value`: null when the device does not have it now; `missing` says why. */
export interface ValueRow {
  key: string;
  provider: string;
  deviceId: string;
  part: string;
  state: string;
  device: DeviceWithValues;
  value: DeviceValueDto | null;
  /** `unreadable`: nobody can say now whether it still exists. */
  missing: 'gone' | 'unreadable' | null;
  visibility: `${DeviceValueVisibility}`;
}

type ValueRef = Pick<ValueRow, 'provider' | 'deviceId' | 'part' | 'state'>;
const keyOf = ({ provider, deviceId, part, state }: ValueRef) => JSON.stringify([provider, deviceId, part, state]);

const UNREADABLE: readonly unknown[] = [DeviceMissingReason.PROVIDER_MISSING, DeviceMissingReason.PROVIDER_UNAVAILABLE];

/** Every value of each device, then what was chosen for it although it does not have it now. */
export function valueRows(
  devices: readonly DeviceWithValues[],
  audiences: readonly DeviceValueAudienceDto[],
): ValueRow[] {
  return devices.flatMap((device) => {
    const own = audiences.filter(({ provider, deviceId }) => provider === device.provider && deviceId === device.id);
    const chosen = new Map(own.map((entry) => [keyOf(entry), entry]));
    const rows = device.values.map((value): ValueRow => {
      const ref = { provider: device.provider, deviceId: device.id, part: value.part, state: value.state };
      const key = keyOf(ref);
      const visibility = chosen.get(key)?.audience ?? DeviceValueVisibility.NOBODY;
      chosen.delete(key);
      return { ...ref, key, device, value, missing: null, visibility };
    });
    const missing = [...chosen].map(([key, { audience, ...ref }]): ValueRow => ({
      ...ref,
      key,
      device,
      value: null,
      missing: UNREADABLE.includes(device.missing) ? 'unreadable' : 'gone',
      visibility: audience,
    }));
    return [...rows, ...missing];
  });
}
