import { DataTable, useDataTableQuery } from '@attraccess/plugins-frontend-ui';
import { useDevicesGetOne, useDevicesGetValueAudiences } from '@attraccess/react-query-client';
import { Card } from '@heroui/react';
import { useMemo } from 'react';
import { deviceWithValues } from './deviceWithValues';
import { ShownOnResources } from './ShownOnResources';
import { useValueColumns } from './useValueColumns';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import { valueRows } from './valueRows';

interface ValueVisibilityCardProps {
  device: { provider: string; id: string };
}

/** In the settings of a device: who sees each of its values. Not there for a device without values. */
export function ValueVisibilityCard({ device }: Readonly<ValueVisibilityCardProps>) {
  const { t } = useValueSettingsTranslations();
  // The page keeps it current.
  const { data: details } = useDevicesGetOne({ path: { provider: device.provider, deviceId: device.id } });
  const audiencesQuery = useDevicesGetValueAudiences();
  const audiencesState = useDataTableQuery(audiencesQuery, { errorMessage: { title: t('loadError') } });
  const audiences = audiencesQuery.data?.audiences;
  const own = useMemo(() => details && deviceWithValues(details), [details]);
  const rows = useMemo(() => (own && audiences ? valueRows([own], audiences) : []), [own, audiences]);
  const [, ...columns] = useValueColumns();
  if (!details || !own || (own.values.length === 0 && rows.length === 0)) return null;

  return (
    <Card data-cy="device-settings-values">
      <Card.Header>
        <Card.Title className="text-base" render={({ children, ...props }) => <h2 {...props}>{children}</h2>}>
          {t('card.title')}
        </Card.Title>
        <Card.Description>{t('card.intro')}</Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        <ShownOnResources flows={details.flows} />
        <DataTable
          aria-label={t('card.title')}
          columns={columns.map((column) => ({ ...column, sortable: false }))}
          rows={rows}
          getRowId={({ key }) => key}
          search={own.values.length > 10 ? { placeholder: t('card.search') } : undefined}
          urlPrefix="values"
          {...audiencesState}
          data-cy="device-value-visibility"
        />
      </Card.Content>
    </Card>
  );
}
