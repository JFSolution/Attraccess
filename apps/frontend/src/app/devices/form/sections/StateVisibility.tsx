import { DeviceValueVisibility } from '@attraccess/react-query-client';
import { useValueSettingsTranslations } from '../../valueSettings/useValueSettingsTranslations';
import { SelectInput } from '../fields/SelectInput';
import type { StateVisibility as Visibility } from '../model/draft';
import { useFormTranslations } from '../useFormTranslations';

interface StateVisibilityProps {
  path: string;
  value: Visibility;
  onChange: (value: Visibility) => void;
}

/** Who sees the state on the resources whose flows use the device. */
export function StateVisibility({ path, value, onChange }: Readonly<StateVisibilityProps>) {
  const { t } = useFormTranslations();
  const { t: tValues } = useValueSettingsTranslations();
  return (
    <SelectInput
      path={`${path}.visibility`}
      label={t('states.visibility')}
      description={t('states.visibilityHint')}
      value={value}
      items={Object.values(DeviceValueVisibility).map((key) => ({ key, label: tValues(`visibility.${key}`) }))}
      onChange={onChange}
    />
  );
}
