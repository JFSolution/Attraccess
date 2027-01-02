import type { ResourceSlotContext } from '@attraccess/plugins-frontend-sdk';
import type { SectionState } from '../../resources/details/overview/model/types';
import { useResourceDeviceValues } from './useResourceDeviceValues';

/** The device values on the page of a resource. Without one the viewer may see there is nothing to show. */
export function useDeviceValuesSection({ resourceId }: ResourceSlotContext): SectionState {
  return { isEmpty: useResourceDeviceValues(resourceId).values.length === 0 };
}
