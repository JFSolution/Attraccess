import { DeviceValueVisibility } from '@attraccess/react-query-client';
import type { DataTableFilter } from '@attraccess/plugins-frontend-ui';
import { deviceName } from '../../shared/deviceName';
import { useSharedTranslations } from '../../shared/useSharedTranslations';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import type { ValueRow } from './valueRows';

const ALL = 'all';
const deviceKey = ({ provider, deviceId }: Pick<ValueRow, 'provider' | 'deviceId'>) => `${provider}/${deviceId}`;

export function useValueFilters(rows: readonly ValueRow[]): DataTableFilter<ValueRow>[] {
  const { t } = useValueSettingsTranslations();
  const { t: tShared } = useSharedTranslations();
  const all = { value: ALL, label: t('filters.all') };
  const devices = new Map(
    rows.map((row) => [deviceKey(row), row.device ? deviceName(row.device, tShared) : tShared('deletedDevice')]),
  );
  return [
    {
      id: 'device',
      label: t('filters.device'),
      defaultValue: ALL,
      options: [
        all,
        ...Array.from(devices, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
      ],
      matches: (row, value) => deviceKey(row) === value,
      'data-cy': 'device-value-filter-device',
    },
    {
      id: 'shown',
      label: t('filters.shown'),
      defaultValue: ALL,
      options: [all, { value: 'yes', label: t('filters.yes') }, { value: 'no', label: t('filters.no') }],
      matches: ({ visibility }, value) => (visibility !== DeviceValueVisibility.NOBODY) === (value === 'yes'),
      'data-cy': 'device-value-filter-shown',
    },
  ];
}
