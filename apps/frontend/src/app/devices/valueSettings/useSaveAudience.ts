import {
  UseDevicesGetValueAudiencesKeyFn,
  useDevicesSaveValueAudience,
  useResourceDeviceValuesGetAllKey,
  type DeviceValueAudiencesDto,
  type SaveDeviceValueAudienceDto,
} from '@attraccess/react-query-client';
import { useQueryClient } from '@tanstack/react-query';
import { withSavedChoice } from './withSavedChoice';

/** Saves who sees one device value, and shows it wherever the choices are held. */
export function useSaveAudience() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useDevicesSaveValueAudience();
  const saveAudience = async (body: SaveDeviceValueAudienceDto) => {
    const saved = await mutateAsync({ body });
    const queryKey = UseDevicesGetValueAudiencesKeyFn();
    // A look that is still under way may have read the earlier choice.
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<DeviceValueAudiencesDto>(queryKey, (held) => withSavedChoice(held, saved, body));
    void queryClient.invalidateQueries({ queryKey: [useResourceDeviceValuesGetAllKey] });
  };
  return { saveAudience, isPending };
}
