import { MQTT_DEVICE_PROVIDER } from '@attraccess/application-models';
import { useMqttDevicesGetOneById } from '@attraccess/react-query-client';
import { MqttDeviceForm } from '../form/MqttDeviceForm';
import { mqttDraftOf } from '../form/model/mqttDraftOf';
import { DeviceDefinition } from './DeviceDefinition';
import { SAVED_DEVICE_QUERY } from './savedDeviceQuery';

interface MqttDeviceDefinitionProps {
  deviceId: string;
  onSaved: () => void;
}

/** The Settings tab of a saved MQTT device: General, Server, Availability, States, Events and Actions. */
export function MqttDeviceDefinition({ deviceId, onSaved }: Readonly<MqttDeviceDefinitionProps>) {
  const query = useMqttDevicesGetOneById({ path: { id: deviceId } }, undefined, SAVED_DEVICE_QUERY);
  return (
    <DeviceDefinition provider={MQTT_DEVICE_PROVIDER} query={query} onSaved={onSaved}>
      {(device, audiences, saved) => (
        <MqttDeviceForm
          deviceId={device.id}
          audiences={audiences}
          initialDraft={mqttDraftOf({ ...device, isSaved: true })}
          onSaved={saved}
        />
      )}
    </DeviceDefinition>
  );
}
