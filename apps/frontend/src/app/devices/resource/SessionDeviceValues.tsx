import { useMatch } from 'react-router-dom';
import { ResourceDeviceValues } from './ResourceDeviceValues';

/** The device values in a running session, for places that show only the session, such as the dashboard. */
export function SessionDeviceValues({ resourceId }: Readonly<{ resourceId: number }>) {
  // The page of the resource shows them right below the session already.
  const page = useMatch('/resources/:resourceId/*');
  if (page?.params.resourceId === String(resourceId)) return null;
  return <ResourceDeviceValues resourceId={resourceId} />;
}
