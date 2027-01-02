import type { DeviceValueAudienceDto, DeviceValueAudiencesDto } from '@attraccess/react-query-client';

type ValueRef = Pick<DeviceValueAudienceDto, 'provider' | 'deviceId' | 'part' | 'state'>;

/**
 * What is held with the choice just saved for one value. The rest of the answer may be older than what is held: another
 * value may have been saved meanwhile, and its answer may have come first.
 */
export function withSavedChoice(
  held: DeviceValueAudiencesDto | undefined,
  saved: DeviceValueAudiencesDto,
  value: ValueRef,
): DeviceValueAudiencesDto {
  if (!held) return saved;
  const isSaved = (entry: ValueRef) =>
    entry.provider === value.provider &&
    entry.deviceId === value.deviceId &&
    entry.part === value.part &&
    entry.state === value.state;
  return { audiences: [...held.audiences.filter((entry) => !isSaved(entry)), ...saved.audiences.filter(isSaved)] };
}
