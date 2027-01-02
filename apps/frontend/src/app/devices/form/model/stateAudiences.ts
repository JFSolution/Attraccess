import { DeviceValueVisibility, type DeviceValueAudienceDto } from '@attraccess/react-query-client';
import type { DraftDevice, DraftState, StateVisibility } from './draft';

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

/** Who sees a state as far as the form knows; `nobody` is the same as no entry. */
export interface HeldAudience {
  part: string;
  state: string;
  audience: StateVisibility;
}

/** What the form knows once `saved` was stored. */
export const withStored = (held: readonly HeldAudience[], saved: StateAudience): HeldAudience[] => [
  ...held.filter(({ part, state }) => part !== saved.part || state !== saved.state),
  ...(saved.audience === DeviceValueVisibility.NOBODY ? [] : [saved]),
];

/** What has to be saved: what differs from `audiences`, and nobody for the states the device no longer has. */
export function changedAudiences(
  states: readonly DraftState<unknown>[],
  audiences: readonly HeldAudience[],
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
