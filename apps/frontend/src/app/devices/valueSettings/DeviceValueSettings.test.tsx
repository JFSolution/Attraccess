import '@testing-library/jest-dom/vitest';
import { UseDevicesGetValueAudiencesKeyFn } from '@attraccess/react-query-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DeviceValueSettings } from './DeviceValueSettings';
import { ValueVisibilityCard } from './ValueVisibilityCard';

const state = vi.hoisted(() => ({
  audiences: undefined as object[] | undefined,
  missing: null as string | null,
  flows: [] as object[],
  save: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
const same = (text: string) => ({ en: text, de: text });
const value = (key: string, name: string) => ({
  part: 'main',
  partName: same('Lock'),
  state: key,
  name: same(name),
  type: 'number',
  unit: '%',
  options: [],
  reading: { available: true, value: 78, unit: '%', observedAt: null, reason: null, lastKnown: null },
});
const flow = (of: object = {}) => ({ id: 1, name: 'Main', stopped: false, resourceId: 7, resourceName: 'Door', ...of });
const lock = {
  provider: 'mqtt',
  id: 'lock',
  name: 'Front door',
  missing: null,
  flows: [flow()],
  values: [value('battery', 'Battery'), value('signal', 'Signal')],
};
const query = (data: object | undefined) => ({
  data,
  isLoading: !data,
  isFetching: false,
  error: null,
  refetch: vi.fn(),
});
vi.mock('@attraccess/react-query-client', async (original) => ({
  ...(await original<typeof import('@attraccess/react-query-client')>()),
  useDevicesGetAll: () =>
    query({
      devices: [
        state.missing ? { ...lock, name: 'lock', missing: state.missing, values: [] } : lock,
        { ...lock, id: 'elsewhere', name: 'Elsewhere', flows: [flow({ resourceId: 8 })] },
      ],
      providers: [],
    }),
  useDevicesGetOne: () => ({
    data: {
      ...lock,
      flows: state.flows,
      parts: [
        {
          key: 'main',
          name: same('Lock'),
          states: lock.values.map(({ state: key, ...rest }) => ({ ...rest, key })),
        },
      ],
    },
  }),
  useDevicesGetValueAudiences: () => query(state.audiences && { audiences: state.audiences }),
  useDevicesSaveValueAudience: () => ({ mutateAsync: state.save, isPending: false }),
}));
vi.mock('../../../components/toastProvider', () => ({
  useToastMessage: () => ({ success: state.success, error: state.error }),
}));

let queryClient: QueryClient;
const show = (content = <DeviceValueSettings resourceId={7} />) => {
  queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{content}</MemoryRouter>
    </QueryClientProvider>,
  );
};
const row = (name: RegExp) => screen.getByRole('row', { name });
const choose = async (name: RegExp, option: string) => {
  await userEvent.click(within(row(name)).getByRole('button', { name: /visible to/ }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};
const ref = { provider: 'mqtt', deviceId: 'lock', part: 'main' };

beforeEach(() => {
  for (const mock of [state.save, state.success, state.error]) mock.mockReset();
  state.audiences = [{ ...ref, state: 'battery', audience: 'managers' }];
  state.missing = null;
});
afterEach(cleanup);

it('lists every value with who sees it and saves another choice at once', async () => {
  const saved = { audiences: [{ ...ref, state: 'battery', audience: 'everyone' }] };
  state.save.mockResolvedValue(saved);
  show();
  expect(row(/Battery/)).toHaveTextContent('Managers only');
  expect(row(/Signal/)).toHaveTextContent('Nobody (not shown)');
  await choose(/Battery/, 'Everyone who sees the resource');
  expect(state.save).toHaveBeenCalledWith({
    body: { ...ref, state: 'battery', audience: 'everyone' },
  });
  await waitFor(() => expect(state.success).toHaveBeenCalled());
  expect(queryClient.getQueryData(UseDevicesGetValueAudiencesKeyFn())).toEqual(saved);
});

it('says so when the choice could not be saved', async () => {
  state.save.mockRejectedValue(new Error('offline'));
  show();
  await choose(/Signal/, 'People allowed to use it');
  await waitFor(() => expect(state.error).toHaveBeenCalled());
  expect(state.success).not.toHaveBeenCalled();
});

it('offers to hide a value that no longer exists', async () => {
  state.audiences = [{ ...ref, state: 'charge', audience: 'everyone' }];
  show();
  expect(row(/charge/)).toHaveTextContent('No longer exists');
  await userEvent.click(within(row(/charge/)).getByRole('button', { name: /visible to/ }));
  expect((await screen.findAllByRole('option')).map(({ textContent }) => textContent)).toEqual([
    'Nobody (not shown)',
    'Everyone who sees the resource',
  ]);
});

it.each([
  ['provider_unavailable', 'Cannot be read at the moment', 'Unknown device'],
  ['provider_missing', 'Cannot be read at the moment', 'Unknown device'],
  ['device_missing', 'No longer exists', 'Deleted device'],
])('says of a device with %s: %s', (missing, text, name) => {
  state.missing = missing;
  show();
  expect(row(/battery/)).toHaveTextContent(text);
  expect(row(/battery/)).toHaveTextContent(name);
});

it('lists only the devices in the flows of the resource', () => {
  state.audiences = [{ ...ref, deviceId: 'elsewhere', state: 'charge', audience: 'everyone' }];
  show();
  expect(screen.queryByText('Elsewhere')).not.toBeInTheDocument();
  expect(screen.queryByText('charge')).not.toBeInTheDocument();
});

it('has the values of one device in its settings, with the resources that show them', async () => {
  state.save.mockResolvedValue({ audiences: [] });
  state.flows = [flow(), flow({ id: 2 }), flow({ id: 3, resourceId: null, resourceName: null })];
  show(<ValueVisibilityCard device={{ provider: 'mqtt', id: 'lock' }} />);
  expect(screen.getByRole('link', { name: 'Door' })).toHaveAttribute('href', '/resources/7');
  expect(screen.queryByRole('columnheader', { name: 'Device' })).not.toBeInTheDocument();
  expect(row(/Battery/)).toHaveTextContent('Managers only');
  await choose(/Signal/, 'People allowed to use it');
  expect(state.save).toHaveBeenCalledWith({ body: { ...ref, state: 'signal', audience: 'allowed' } });
});

it('says that the values are shown nowhere while no running flow of a resource uses the device', () => {
  state.flows = [flow({ stopped: true }), flow({ id: 3, resourceId: null })];
  show(<ValueVisibilityCard device={{ provider: 'mqtt', id: 'lock' }} />);
  expect(screen.getByText(/shown nowhere yet/)).toBeInTheDocument();
});

it('does not call values hidden while nobody knows who sees them', () => {
  state.audiences = undefined;
  show();
  expect(screen.queryByText('Nobody (not shown)')).not.toBeInTheDocument();
});
