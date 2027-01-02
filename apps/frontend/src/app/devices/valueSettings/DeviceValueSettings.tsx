import { DataTable, useDataTableQuery } from '@attraccess/plugins-frontend-ui';
import { useDevicesGetAll, useDevicesGetValueAudiences } from '@attraccess/react-query-client';
import { useMemo } from 'react';
import { refreshInterval } from '../shared/refreshInterval';
import { useValueColumns } from './useValueColumns';
import { useValueFilters } from './useValueFilters';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import { valueRows } from './valueRows';

/** In the settings of a resource: the values of the devices in its flows, and who sees each. */
export function DeviceValueSettings({ resourceId }: Readonly<{ resourceId: number }>) {
  const { t } = useValueSettingsTranslations();
  const devicesQuery = useDevicesGetAll({}, undefined, { refetchInterval: refreshInterval });
  const audiencesQuery = useDevicesGetValueAudiences();
  const errorMessage = { title: t('loadError') };
  const devicesState = useDataTableQuery(devicesQuery, { errorMessage });
  const audiencesState = useDataTableQuery(audiencesQuery, { errorMessage });
  const devices = devicesQuery.data?.devices;
  const audiences = audiencesQuery.data?.audiences;
  const rows = useMemo(() => {
    // Without who sees them every value would look hidden.
    if (!devices || !audiences) return [];
    const used = devices.filter(({ flows }) => flows.some((flow) => flow.resourceId === resourceId && !flow.stopped));
    return valueRows(used, audiences);
  }, [devices, audiences, resourceId]);
  const columns = useValueColumns();
  const filters = useValueFilters(rows);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t('intro')}</p>
      <DataTable
        aria-label={t('title')}
        columns={columns}
        rows={rows}
        getRowId={({ key }) => key}
        search={{ placeholder: t('search') }}
        filters={filters}
        defaultSort={{ column: 'device', direction: 'ascending' }}
        {...(audiences ? devicesState : audiencesState)}
        emptyMessage={t('empty')}
        data-cy="device-value-settings"
      />
    </div>
  );
}
