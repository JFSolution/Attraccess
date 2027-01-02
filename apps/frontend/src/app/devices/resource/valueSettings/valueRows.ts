import {
  DeviceProviderStatus,
  DeviceValueVisibility,
  type DeviceListDto,
  type DeviceListItemDto,
  type DeviceValueAudienceDto,
  type DeviceValueDto,
} from '@attraccess/react-query-client';

/** One device value with who sees it on the resource. `value`: null when nobody has it now; `missing` says why. */
export interface ValueRow {
  key: string;
  provider: string;
  deviceId: string;
  part: string;
  state: string;
  device: DeviceListItemDto | null;
  value: DeviceValueDto | null;
  /** `unreadable`: nobody can say now whether it still exists. */
  missing: 'gone' | 'unreadable' | null;
  visibility: `${DeviceValueVisibility}`;
}

type ValueRef = Pick<ValueRow, 'provider' | 'deviceId' | 'part' | 'state'>;
const keyOf = ({ provider, deviceId, part, state }: ValueRef) => JSON.stringify([provider, deviceId, part, state]);

/** Every value of every device, then what was chosen for the resource although no device has it now. */
export function valueRows(
  { devices, providers }: DeviceListDto,
  audiences: readonly DeviceValueAudienceDto[],
): ValueRow[] {
  const ready = new Set(providers.filter(({ status }) => status === DeviceProviderStatus.READY).map(({ key }) => key));
  const chosen = new Map(audiences.map((entry) => [keyOf(entry), entry]));
  const rows = devices.flatMap((device) =>
    device.values.map((value): ValueRow => {
      const ref = { provider: device.provider, deviceId: device.id, part: value.part, state: value.state };
      const key = keyOf(ref);
      const visibility = chosen.get(key)?.audience ?? DeviceValueVisibility.NOBODY;
      chosen.delete(key);
      return { ...ref, key, device, value, missing: null, visibility };
    }),
  );
  const missing = [...chosen].map(([key, { audience, ...ref }]): ValueRow => ({
    ...ref,
    key,
    device: devices.find(({ provider, id }) => provider === ref.provider && id === ref.deviceId) ?? null,
    value: null,
    missing: ready.has(ref.provider) ? 'gone' : 'unreadable',
    visibility: audience,
  }));
  return [...rows, ...missing];
}
