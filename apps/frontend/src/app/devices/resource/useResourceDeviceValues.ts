import { useResourceDeviceValuesGetAll } from '@attraccess/react-query-client';
import { refreshInterval } from '../shared/refreshInterval';

/** The device values of a resource that the viewer may see, kept current while there are any. */
export function useResourceDeviceValues(resourceId: number) {
  const { data, isError } = useResourceDeviceValuesGetAll({ path: { resourceId } }, undefined, {
    refetchInterval: (query) => (query.state.data?.values.length ? refreshInterval(query) : false),
  });
  return { values: data?.values ?? [], isError };
}
