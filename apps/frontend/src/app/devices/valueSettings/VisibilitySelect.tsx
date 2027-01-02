import { DeviceValueVisibility } from '@attraccess/react-query-client';
import { Select } from '../../../components/select';
import { useToastMessage } from '../../../components/toastProvider';
import { deviceErrorText } from '../shared/deviceErrorText';
import { useSaveAudience } from './useSaveAudience';
import { useValueSettingsTranslations } from './useValueSettingsTranslations';
import type { ValueRow } from './valueRows';

const VISIBILITIES = Object.values(DeviceValueVisibility);

interface VisibilitySelectProps {
  row: ValueRow;
  label: string;
}

/** Who sees one value; saved at once. */
export function VisibilitySelect({ row, label }: Readonly<VisibilitySelectProps>) {
  const { t, language } = useValueSettingsTranslations();
  const toast = useToastMessage();
  const { saveAudience, isPending } = useSaveAudience();
  const { provider, deviceId, part, state, visibility, value } = row;
  // A value nobody has now can only be hidden.
  const offered = VISIBILITIES.filter((key) => value || key === DeviceValueVisibility.NOBODY || key === visibility);

  const save = async (key: string) => {
    const audience = VISIBILITIES.find((item) => item === key);
    if (!audience || audience === visibility) return;
    try {
      await saveAudience({ provider, deviceId, part, state, audience });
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
