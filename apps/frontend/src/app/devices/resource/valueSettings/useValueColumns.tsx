import type { DataTableColumn } from '@attraccess/plugins-frontend-ui';
import { DeviceReadingText } from '../../shared/DeviceReadingText';
import { DeviceThumbnail } from '../../shared/DeviceThumbnail';
import { deviceValueName } from '../../shared/deviceValueName';
import { useSharedTranslations } from '../../shared/useSharedTranslations';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import { rowDeviceName } from './rowDeviceName';
import type { ValueRow } from './valueRows';
import { VisibilitySelect } from './VisibilitySelect';

/** Not sortable by visibility: a row would jump away while it is being changed. */
export function useValueColumns(resourceId: number): DataTableColumn<ValueRow>[] {
  const { t, language } = useValueSettingsTranslations();
  const { t: tShared } = useSharedTranslations();
  const nameOfDevice = (row: ValueRow) => rowDeviceName(row, tShared);
  const nameOfValue = ({ value, state }: ValueRow) => (value ? deviceValueName(value, language) : state);
  return [
    {
      id: 'device',
      header: t('columns.device'),
      sortable: true,
      searchable: true,
      sortValue: nameOfDevice,
      searchValue: (row) => [nameOfDevice(row)],
      cell: (row) => (
        <div className="flex items-center gap-2">
          <DeviceThumbnail picture={row.device?.picture} size="xs" />
          <span className="wrap-anywhere">{nameOfDevice(row)}</span>
        </div>
      ),
    },
    {
      id: 'value',
      header: t('columns.value'),
      isRowHeader: true,
      sortable: true,
      searchable: true,
      sortValue: nameOfValue,
      searchValue: (row) => [nameOfValue(row)],
      cell: (row) => <span className="font-medium wrap-anywhere">{nameOfValue(row)}</span>,
    },
    {
      id: 'now',
      header: t('columns.now'),
      cell: ({ value, missing }) =>
        value ? (
          <DeviceReadingText kind={value} reading={value.reading} />
        ) : (
          <span className="text-muted">{t(missing === 'unreadable' ? 'unreadable' : 'gone')}</span>
        ),
    },
    {
      id: 'visibility',
      header: t('columns.visibility'),
      cell: (row) => (
        <VisibilitySelect
          resourceId={resourceId}
          row={row}
          label={t('visibilityOf', { value: nameOfValue(row), device: nameOfDevice(row) })}
        />
      ),
    },
  ];
}
