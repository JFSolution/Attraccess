// The device values on the page of a resource: of the devices in its flows, each person gets only what is meant for them.
import type { AuthenticatedUser, DeviceDescription, DeviceReading } from '@attraccess/plugins-backend-sdk';
import { Inject, Injectable } from '@nestjs/common';
import { DEVICE_FLOW_LOOKUP, type DeviceFlowLookup } from '../../devices/directory/device-flow-lookup.port';
import { DeviceLookupService } from '../../devices/directory/device-lookup.service';
import { DevicePresenterService } from '../../devices/directory/device-presenter.service';
import { DeviceViewService } from '../../devices/directory/device-view.service';
import { useOf, usesByDevice } from '../../devices/directory/node-use';
import type { DeviceRef } from '../../devices/model/node-config';
import {
  DEVICE_VALUE_AUDIENCE_STORE,
  type DeviceValueAudience,
  type DeviceValueAudienceStore,
  type ShownDeviceValue,
} from '../../devices/value-audiences/device-value-audience-store.port';
import { ResourceUsageService } from '../usage/sessions/resource-usage.service';
import { isResourceManager } from '../visibility/is-resource-manager';
import type { ResourceDeviceValueDto, ResourceDeviceValuesDto } from './resource-device-values.dto';

const isManager = (user: AuthenticatedUser) => user.effectivePermissions?.has('resources.update') === true;

/** Why a value is missing can be a sentence for administrators, with addresses in it. */
const withoutReason = (reading: DeviceReading): DeviceReading => ({ ...reading, reason: null, quality: null });

@Injectable()
export class ResourceDeviceValuesService {
  constructor(
    @Inject(DEVICE_VALUE_AUDIENCE_STORE) private readonly store: Pick<DeviceValueAudienceStore, 'all'>,
    @Inject(DEVICE_FLOW_LOOKUP) private readonly flows: DeviceFlowLookup,
    private readonly usage: ResourceUsageService,
    private readonly lookup: DeviceLookupService,
    private readonly view: DeviceViewService,
    private readonly present: DevicePresenterService,
  ) {}

  /** What this person may see. A value whose device is gone or replaced is left out. */
  async visibleTo(user: AuthenticatedUser, resourceId: number): Promise<ResourceDeviceValuesDto> {
    const chosen = await this.chosenFor(resourceId);
    const audiences = await this.audiencesOf(
      user,
      resourceId,
      chosen.flatMap(({ values }) => values),
    );
    const seen = chosen
      .map(({ device, values }) => ({ device, values: values.filter(({ audience }) => audiences.has(audience)) }))
      .filter(({ values }) => values.length > 0);
    const devices = await Promise.all(
      seen.map(async (entry) => ({ ...entry, description: await this.described(entry.device) })),
    );
    // Nobody waits for, or keeps awake, a device of which they see nothing.
    await this.view.look(
      devices
        .filter(({ description }) => description)
        .map(({ device, values }) => ({ ...device, focus: values.map(({ part, state }) => ({ part, state })) })),
    );
    return {
      values: devices.flatMap(({ device, description, values }) => {
        if (!description) return [];
        return this.present.values(device, description).flatMap((value): ResourceDeviceValueDto[] => {
          const shown = values.find(({ part, state }) => part === value.part && state === value.state);
          if (!shown) return [];
          const reading = isManager(user) ? value.reading : withoutReason(value.reading);
          return [{ ...value, reading, id: shown.id, deviceName: description.name, audience: shown.audience }];
        });
      }),
    };
  }

  /** The devices in the flows of the resource with the values somebody may see. */
  private async chosenFor(resourceId: number): Promise<{ device: DeviceRef; values: ShownDeviceValue[] }[]> {
    const all = await this.store.all();
    if (all.length === 0) return [];
    // As in the device list of the resource: a stopped flow does nothing with its devices.
    const nodes = (await this.flows.findDeviceNodes({ resourceId })).filter(({ flow }) => !flow.stopped);
    return usesByDevice(nodes.map(useOf)).map(({ device }) => ({
      device,
      values: all.filter(({ provider, deviceId }) => provider === device.provider && deviceId === device.deviceId),
    }));
  }

  private async audiencesOf(
    user: AuthenticatedUser,
    resourceId: number,
    chosen: readonly ShownDeviceValue[],
  ): Promise<ReadonlySet<DeviceValueAudience>> {
    if (isManager(user)) return new Set<DeviceValueAudience>(['everyone', 'allowed', 'managers']);
    const isAsked = chosen.some(({ audience }) => audience === 'allowed');
    return new Set<DeviceValueAudience>(
      isAsked && (await this.isAllowed(user, resourceId)) ? ['everyone', 'allowed'] : ['everyone'],
    );
  }

  /** Null for a device that is gone or that the device list leaves out because another one stands for it. */
  private async described(device: DeviceRef): Promise<DeviceDescription | null> {
    const { description } = await this.lookup.find(device);
    return description && !(await this.lookup.isReplaced(description)) ? description : null;
  }

  /** Under supervision people use a resource they may not use alone. */
  private async isAllowed(user: AuthenticatedUser, resourceId: number): Promise<boolean> {
    if (isResourceManager(user) || (await this.usage.canControllResource(resourceId, user))) return true;
    return (await this.usage.getActiveSession(resourceId, undefined, user.id))?.userId === user.id;
  }
}
