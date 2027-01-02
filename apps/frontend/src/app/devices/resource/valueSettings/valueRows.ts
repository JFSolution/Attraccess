import {
  DeviceValueVisibility,
  type DeviceListItemDto,
  type DeviceValueAudienceDto,
  type DeviceValueDto,
} from '@attraccess/react-query-client';

/** One device value with who sees it on the resource. `value`: null when the device no longer has it. */
export interface ValueRow {
  key: string;
  provider: string;
  deviceId: string;
  part: string;
  state: string;
  device: DeviceListItemDto | null;
  value: DeviceValueDto | null;
  visibility: `${DeviceValueVisibility}`;
}

type ValueRef = Pick<ValueRow, 'provider' | 'deviceId' | 'part' | 'state'>;
const keyOf = ({ provider, deviceId, part, state }: ValueRef) => JSON.stringify([provider, deviceId, part, state]);

/** Every value of every device, then what the resource still shows although nobody has it any more. */
export function valueRows(
  devices: readonly DeviceListItemDto[],
  audiences: readonly DeviceValueAudienceDto[],
): ValueRow[] {
  const chosen = new Map(audiences.map((entry) => [keyOf(entry), entry]));
  const rows = devices.flatMap((device) =>
    device.values.map((value): ValueRow => {
      const ref = { provider: device.provider, deviceId: device.id, part: value.part, state: value.state };
      const key = keyOf(ref);
      const visibility = chosen.get(key)?.audience ?? DeviceValueVisibility.NOBODY;
      chosen.delete(key);
      return { ...ref, key, device, value, visibility };
    }),
  );
  const gone = [...chosen].map(([key, { audience, ...ref }]): ValueRow => ({
    ...ref,
    key,
    device: devices.find(({ provider, id }) => provider === ref.provider && id === ref.deviceId) ?? null,
    value: null,
    visibility: audience,
  }));
  return [...rows, ...gone];
}
