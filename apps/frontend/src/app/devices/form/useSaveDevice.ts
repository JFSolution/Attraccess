import type { CustomDeviceProviderKey } from '@attraccess/application-models';
import type { ApiError } from '@attraccess/react-query-client';
import { useEffect, useState } from 'react';
import { useToastMessage } from '../../../components/toastProvider';
import { getApiErrorMessage } from '../../../utils/apiError';
import { useRefreshDevices } from '../shared/useRefreshDevices';
import { useSaveAudience } from '../valueSettings/useSaveAudience';
import type { DeviceKindApi, SaveBody } from './deviceKindApi';
import { issuesOf, type DeviceIssue } from './issues';
import type { StateAudience } from './model/stateAudiences';
import { useFormTranslations } from './useFormTranslations';

/** Creates or updates a device, saves who sees its states, and then tells `onSaved`. What the API does not accept is given to `onIssues`. */
export function useSaveDevice(
  provider: CustomDeviceProviderKey,
  api: DeviceKindApi,
  deviceId: string | undefined,
  onIssues: (issues: readonly DeviceIssue[]) => void,
  onSaved: (id: string) => void,
) {
  const { t } = useFormTranslations();
  const toast = useToastMessage();
  const refresh = useRefreshDevices();
  const { saveAudience, isPending } = useSaveAudience();
  const [savedId, setSavedId] = useState<string | null>(null);

  // After the render that tells the guard against unsaved changes that there are none any more.
  useEffect(() => {
    if (savedId !== null) onSaved(savedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Once per save.
  }, [savedId]);

  /** One after the other: each answer updates what is held. The device is saved already, so a failure is only told. */
  const saveAudiences = async (id: string, audiences: readonly StateAudience[]) => {
    try {
      for (const audience of audiences) await saveAudience({ provider, deviceId: id, ...audience });
      return true;
    } catch (error) {
      toast.error({ title: t('audienceError'), description: getApiErrorMessage(error as ApiError | Error) });
      return false;
    }
  };

  const save = async (body: SaveBody, audiences: readonly StateAudience[]) => {
    onIssues([]);
    try {
      const { id } = await api.save(deviceId, body);
      if (await saveAudiences(id, audiences)) toast.success({ title: t(deviceId === undefined ? 'created' : 'saved') });
      void refresh();
      setSavedId(id);
    } catch (error) {
      const issues = issuesOf(error);
      if (issues) onIssues(issues);
      else toast.error({ title: t('saveError'), description: getApiErrorMessage(error as ApiError | Error) });
    }
  };

  return { save, isSaving: api.isSaving || isPending, isSaved: savedId !== null };
}
