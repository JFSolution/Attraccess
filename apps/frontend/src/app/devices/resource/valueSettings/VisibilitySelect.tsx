import {
  DeviceValueVisibility,
  UseResourceDeviceValuesGetAudiencesKeyFn,
  useResourceDeviceValuesGetAllKey,
  useResourceDeviceValuesSaveAudience,
  type DeviceValueAudiencesDto,
} from '@attraccess/react-query-client';
import { useQueryClient } from '@tanstack/react-query';
import { Select } from '../../../../components/select';
import { useToastMessage } from '../../../../components/toastProvider';
import { deviceErrorText } from '../../shared/deviceErrorText';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import { withSavedChoice } from './withSavedChoice';
import type { ValueRow } from './valueRows';

const VISIBILITIES = Object.values(DeviceValueVisibility);

interface VisibilitySelectProps {
  resourceId: number;
  row: ValueRow;
  label: string;
}

/** Who sees one value; saved at once. */
export function VisibilitySelect({ resourceId, row, label }: Readonly<VisibilitySelectProps>) {
  const { t, language } = useValueSettingsTranslations();
  const toast = useToastMessage();
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useResourceDeviceValuesSaveAudience();
  const { provider, deviceId, part, state, visibility, value } = row;
  // A value nobody has now can only be taken off the page.
  const offered = VISIBILITIES.filter((key) => value || key === DeviceValueVisibility.NOBODY || key === visibility);

  const save = async (key: string) => {
    const audience = VISIBILITIES.find((item) => item === key);
    if (!audience || audience === visibility) return;
    try {
      const saved = await mutateAsync({
        path: { resourceId },
        body: { provider, deviceId, part, state, audience },
      });
      const queryKey = UseResourceDeviceValuesGetAudiencesKeyFn({ path: { resourceId } });
      // A look that is still under way may have read the earlier choice.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<DeviceValueAudiencesDto>(queryKey, (held) =>
        withSavedChoice(held, saved, { provider, deviceId, part, state }),
      );
      void queryClient.invalidateQueries({ queryKey: [useResourceDeviceValuesGetAllKey] });
      toast.success({ title: t('saved') });
    } catch (failure) {
      toast.error({ title: t('saveError'), description: deviceErrorText(failure, t('forbidden'), language) });
    }
  };

  return (
    <Select
      aria-label={label}
      className="min-w-52"
      value={visibility}
      items={offered.map((key) => ({ key, label: t(`visibility.${key}`) }))}
      onChange={(key) => void save(key)}
      isDisabled={isPending}
      data-cy={`device-value-visibility-${part}-${state}`}
    />
  );
}
