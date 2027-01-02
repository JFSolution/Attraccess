import { DeviceValueVisibility, type DeviceValueAudienceDto } from '@attraccess/react-query-client';
import type { DraftDevice, DraftState } from './draft';

// Who sees a state is not part of the definition: it is stored for each device value and saved after the device.

/** HTTP and MQTT devices have one part (`MAIN_DEVICE_PART` of the API). */
const PART = 'main';

/** The draft with who sees each of its states now. `audiences`: those of this device. */
export const withAudiences = <Draft extends DraftDevice<unknown, unknown>>(
  draft: Draft,
  audiences: readonly DeviceValueAudienceDto[],
): Draft => ({
  ...draft,
  states: draft.states.map((state) => ({
    ...state,
    visibility: audiences.find((entry) => entry.state === state.key)?.audience ?? DeviceValueVisibility.NOBODY,
  })),
});

export interface StateAudience {
  part: string;
  state: string;
  audience: DeviceValueVisibility;
}

/** What has to be saved: what differs from `audiences`, and nobody for the states the device no longer has. */
export function changedAudiences(
  states: readonly DraftState<unknown>[],
  audiences: readonly DeviceValueAudienceDto[],
): StateAudience[] {
  const gone = audiences
    .filter((entry) => !states.some(({ key }) => key === entry.state))
    .map(({ part, state }) => ({ part, state, audience: DeviceValueVisibility.NOBODY }));
  const changed = states
    .filter(({ key, visibility }) => {
      const held = audiences.find((entry) => entry.state === key)?.audience ?? DeviceValueVisibility.NOBODY;
      return held !== visibility;
    })
    .map(({ key, visibility }) => ({ part: PART, state: key, audience: visibility as DeviceValueVisibility }));
  return [...gone, ...changed];
}
