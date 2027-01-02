import { HTTP_DEVICE_PROVIDER } from '@attraccess/application-models';
import { useHttpDevicesGetOneById } from '@attraccess/react-query-client';
import { HttpDeviceForm } from '../form/HttpDeviceForm';
import { httpDraftOf } from '../form/model/httpDraftOf';
import { DeviceDefinition } from './DeviceDefinition';
import { SAVED_DEVICE_QUERY } from './savedDeviceQuery';

interface HttpDeviceDefinitionProps {
  deviceId: string;
  onSaved: () => void;
}

/** The Settings tab of a saved HTTP device: General, Connection, States and Actions. */
export function HttpDeviceDefinition({ deviceId, onSaved }: Readonly<HttpDeviceDefinitionProps>) {
  const query = useHttpDevicesGetOneById({ path: { id: deviceId } }, undefined, SAVED_DEVICE_QUERY);
  return (
    <DeviceDefinition provider={HTTP_DEVICE_PROVIDER} query={query} onSaved={onSaved}>
      {(device, audiences, saved) => (
        <HttpDeviceForm
          deviceId={device.id}
          audiences={audiences}
          initialDraft={httpDraftOf({ ...device, isSaved: true })}
          onSaved={saved}
        />
      )}
    </DeviceDefinition>
  );
}
