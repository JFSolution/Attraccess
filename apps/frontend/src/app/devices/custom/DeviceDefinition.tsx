import type { CustomDeviceProviderKey } from '@attraccess/application-models';
import { StatusAlert } from '@attraccess/plugins-frontend-ui';
import { useDevicesGetValueAudiences, type DeviceValueAudienceDto } from '@attraccess/react-query-client';
import { Spinner } from '@heroui/react';
import { Fragment, useState, type ReactNode } from 'react';
import { useFormTranslations } from '../form/useFormTranslations';

interface SavedDevice {
  id: string;
  updatedAt: string;
}

interface DeviceDefinitionProps<Device extends SavedDevice> {
  provider: CustomDeviceProviderKey;
  /** The saved device as its kind's route gave it. */
  query: { data?: Device; error?: unknown; refetch: () => Promise<{ isError: boolean }> };
  onSaved: () => void;
  /** The form of the kind; `onSaved` asks for the device again. `audiences`: who sees its values. */
  children: (device: Device, audiences: readonly DeviceValueAudienceDto[], onSaved: () => void) => ReactNode;
}

/** Loads a saved HTTP or MQTT device for its form; the form starts over from what was stored after each save. */
export function DeviceDefinition<Device extends SavedDevice>(props: Readonly<DeviceDefinitionProps<Device>>) {
  const { provider, query, onSaved, children } = props;
  const { t } = useFormTranslations();
  const [saves, setSaves] = useState(0);
  const { data: device, error, refetch } = query;
  // A form must not start from stale choices.
  const audiencesQuery = useDevicesGetValueAudiences({}, undefined, { refetchOnMount: 'always' });
  const audiences = audiencesQuery.isFetchedAfterMount ? audiencesQuery.data?.audiences : undefined;
  if (device && audiences) {
    const saved = () => {
      onSaved();
      // `updatedAt` stays when only who sees a state was changed.
      void refetch().then(({ isError }) => !isError && setSaves((count) => count + 1));
    };
    const own = audiences.filter((entry) => entry.provider === provider && entry.deviceId === device.id);
    // After a save the form starts over from what was stored.
    return <Fragment key={`${device.id}-${device.updatedAt}-${saves}`}>{children(device, own, saved)}</Fragment>;
  }
  return error || audiencesQuery.error ? (
    <StatusAlert status="danger" title={t('loadError')} />
  ) : (
    <Spinner aria-label={t('loading')} />
  );
}
