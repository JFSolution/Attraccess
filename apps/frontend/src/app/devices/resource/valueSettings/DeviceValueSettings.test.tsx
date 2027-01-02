import '@testing-library/jest-dom/vitest';
import { UseResourceDeviceValuesGetAudiencesKeyFn } from '@attraccess/react-query-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DeviceValueSettings } from './DeviceValueSettings';

const state = vi.hoisted(() => ({
  audiences: undefined as object[] | undefined,
  providerStatus: 'ready',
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
const lock = {
  provider: 'mqtt',
  id: 'lock',
  name: 'Front door',
  missing: null,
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
  useDevicesGetAll: () => query({ devices: [lock], providers: [{ key: 'mqtt', status: state.providerStatus }] }),
  useResourceDeviceValuesGetAudiences: () => query(state.audiences && { audiences: state.audiences }),
  useResourceDeviceValuesSaveAudience: () => ({ mutateAsync: state.save, isPending: false }),
}));
vi.mock('../../../../components/toastProvider', () => ({
  useToastMessage: () => ({ success: state.success, error: state.error }),
}));

let queryClient: QueryClient;
const show = () => {
  queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DeviceValueSettings resourceId={7} />
      </MemoryRouter>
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
  state.providerStatus = 'ready';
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
    path: { resourceId: 7 },
    body: { ...ref, state: 'battery', audience: 'everyone' },
  });
  await waitFor(() => expect(state.success).toHaveBeenCalled());
  expect(queryClient.getQueryData(UseResourceDeviceValuesGetAudiencesKeyFn({ path: { resourceId: 7 } }))).toEqual(
    saved,
  );
});

it('says so when the choice could not be saved', async () => {
  state.save.mockRejectedValue(new Error('offline'));
  show();
  await choose(/Signal/, 'People allowed to use it');
  await waitFor(() => expect(state.error).toHaveBeenCalled());
  expect(state.success).not.toHaveBeenCalled();
});

it('offers to take a value off the page that no longer exists', async () => {
  state.audiences = [{ ...ref, deviceId: 'old', state: 'charge', audience: 'everyone' }];
  show();
  expect(row(/charge/)).toHaveTextContent('Deleted or replaced');
  await userEvent.click(within(row(/charge/)).getByRole('button', { name: /visible to/ }));
  expect((await screen.findAllByRole('option')).map(({ textContent }) => textContent)).toEqual([
    'Nobody (not shown)',
    'Everyone who sees the resource',
  ]);
});

it.each([
  ['mqtt', 'not_answering'],
  ['plugin-that-is-off', 'ready'],
])('does not call a value of %s deleted while nobody can ask for it', (provider, status) => {
  state.providerStatus = status;
  state.audiences = [{ ...ref, provider, deviceId: 'old', state: 'charge', audience: 'everyone' }];
  show();
  expect(row(/charge/)).toHaveTextContent('Cannot be read at the moment');
  expect(row(/charge/)).toHaveTextContent('Unknown device');
  expect(row(/charge/)).not.toHaveTextContent(/deleted/i);
});

it('does not call values hidden while nobody knows who sees them', () => {
  state.audiences = undefined;
  show();
  expect(screen.queryByText('Nobody (not shown)')).not.toBeInTheDocument();
});
