import { StatusAlert, useTranslations } from '@attraccess/plugins-frontend-ui';
import { DeviceValueAudience } from '@attraccess/react-query-client';
import { DeviceReadingText } from '../shared/DeviceReadingText';
import { deviceValueName } from '../shared/deviceValueName';
import de from './de.json';
import en from './en.json';
import { useResourceDeviceValues } from './useResourceDeviceValues';

/** The device values of a resource that the viewer may see, each with its name. Nothing without any. */
export function ResourceDeviceValues({ resourceId }: Readonly<{ resourceId: number }>) {
  const { t, language } = useTranslations({ en, de });
  const { values, isError } = useResourceDeviceValues(resourceId);
  if (values.length === 0) return null;
  const hasSeveralDevices = new Set(values.map(({ deviceName }) => deviceName)).size > 1;
  return (
    <section aria-label={t('values.title')} className="flex flex-col gap-2 text-sm" data-cy="resource-device-values">
      <h2 className="font-medium">{t('values.title')}</h2>
      {isError && <StatusAlert status="warning" title={t('values.refreshError')} />}
      <dl className="divide-y divide-separator">
        {values.map((value) => (
          <div
            key={value.id}
            className="flex flex-wrap items-baseline justify-between gap-x-4 py-2"
            data-cy="resource-device-value"
          >
            <dt className="text-muted wrap-anywhere">
              {deviceValueName(value, language)}
              {hasSeveralDevices && <span className="block text-xs">{value.deviceName}</span>}
              {value.audience === DeviceValueAudience.MANAGERS && (
                <span className="block text-xs">{t('values.managersOnly')}</span>
              )}
            </dt>
            <dd className="text-end">
              <DeviceReadingText kind={value} reading={value.reading} isDetailed />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
