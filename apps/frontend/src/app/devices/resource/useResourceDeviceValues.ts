import { useResourceDeviceValuesGetAll } from '@attraccess/react-query-client';
import { refreshInterval } from '../shared/refreshInterval';

/** The device values of a resource that the viewer may see. Asks again also without any: a device may come back. */
export function useResourceDeviceValues(resourceId: number) {
  const { data, isError } = useResourceDeviceValuesGetAll({ path: { resourceId } }, undefined, {
    refetchInterval: refreshInterval,
  });
  return { values: data?.values ?? [], isError };
}
