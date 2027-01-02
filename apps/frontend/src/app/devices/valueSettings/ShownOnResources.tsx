import { StatusAlert } from '@attraccess/plugins-frontend-ui';
import type { DeviceFlowDto } from '@attraccess/react-query-client';
import { Link } from 'react-router-dom';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';

/** The resources that show the values of a device: those with a flow that uses it. */
export function ShownOnResources({ flows }: Readonly<{ flows: readonly DeviceFlowDto[] }>) {
  const { t } = useValueSettingsTranslations();
  const resources = new Map<number, string>();
  for (const { resourceId, resourceName, stopped } of flows)
    if (resourceId !== null && !stopped) resources.set(resourceId, resourceName ?? String(resourceId));
  if (resources.size === 0) return <StatusAlert status="warning" title={t('card.noResource')} />;
  return (
    <p className="text-sm">
      <span className="text-muted">{t('card.shownOn')}</span>{' '}
      {[...resources].map(([id, name], index) => (
        <span key={id}>
          {index > 0 && ', '}
          <Link to={`/resources/${id}`} className="text-accent hover:underline wrap-anywhere">
            {name}
          </Link>
        </span>
      ))}
    </p>
  );
}
