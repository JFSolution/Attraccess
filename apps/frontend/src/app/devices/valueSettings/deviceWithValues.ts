import type { DeviceDetailsDto } from '@attraccess/react-query-client';
import type { DeviceWithValues } from './valueRows';

/** The device of its own page as the device list has it: with one list of values instead of its parts. */
export function deviceWithValues({ parts, ...device }: DeviceDetailsDto): DeviceWithValues {
  return {
    ...device,
    values: parts.flatMap((part) =>
      part.states.map(({ key, name, type, unit, options, reading }) => ({
        part: part.key,
        partName: part.name,
        state: key,
        name,
        type,
        unit: unit ?? null,
        options: options ?? [],
        reading,
      })),
    ),
  };
}
