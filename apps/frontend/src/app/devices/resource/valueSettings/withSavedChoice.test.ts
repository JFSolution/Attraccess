import { DeviceValueAudience } from '@attraccess/react-query-client';
import { expect, it } from 'vitest';
import { withSavedChoice } from './withSavedChoice';

const progress = { provider: 'mqtt', deviceId: 'printer', part: 'main', state: 'progress' };
const power = { ...progress, state: 'power' };
const everyone = DeviceValueAudience.EVERYONE;

it('keeps a newer choice for another value when an older answer arrives last', () => {
  // Power was hidden meanwhile; the answer for progress was read before that.
  const late = {
    audiences: [
      { ...power, audience: everyone },
      { ...progress, audience: everyone },
    ],
  };
  expect(withSavedChoice({ audiences: [] }, late, progress)).toEqual({
    audiences: [{ ...progress, audience: everyone }],
  });
});

it('takes off what was saved as hidden, and takes the whole answer when nothing is held', () => {
  const held = {
    audiences: [
      { ...progress, audience: everyone },
      { ...power, audience: everyone },
    ],
  };
  expect(withSavedChoice(held, { audiences: [] }, progress)).toEqual({ audiences: [{ ...power, audience: everyone }] });
  expect(withSavedChoice(undefined, held, progress)).toBe(held);
});
