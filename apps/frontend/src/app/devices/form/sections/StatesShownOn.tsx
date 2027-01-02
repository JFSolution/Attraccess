import { useDevicesGetOne } from '@attraccess/react-query-client';
import { ShownOnResources } from '../../valueSettings/ShownOnResources';
import { useDeviceForm } from '../DeviceFormContext';

/** The resources that show the states of the saved device. */
export function StatesShownOn({ deviceId }: Readonly<{ deviceId: string }>) {
  const { provider } = useDeviceForm();
  // The page keeps it current.
  const { data: device } = useDevicesGetOne({ path: { provider, deviceId } });
  return device ? <ShownOnResources flows={device.flows} /> : null;
}
