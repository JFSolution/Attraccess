import '@testing-library/jest-dom/vitest';
import { useTranslationState } from '@attraccess/plugins-frontend-ui';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { ResourceDeviceValues } from './ResourceDeviceValues';
import { SessionDeviceValues } from './SessionDeviceValues';

const state = vi.hoisted(() => ({
  values: [] as object[],
  isError: false,
  options: {} as { refetchInterval?: unknown },
}));
vi.mock('@attraccess/react-query-client', async (original) => ({
  ...(await original<typeof import('@attraccess/react-query-client')>()),
  useResourceDeviceValuesGetAll: (_request: object, _key: undefined, options: typeof state.options) => {
    state.options = options;
    return { data: { values: state.values }, isError: state.isError };
  },
}));

const text = (en: string, de: string) => ({ en, de });
const reading = { available: true, value: 78, unit: '%', observedAt: null, reason: null, lastKnown: null };
const battery = {
  id: 1,
  part: 'main',
  partName: text('Lock', 'Schloss'),
  state: 'battery',
  name: text('Battery', 'Akku'),
  type: 'number',
  unit: '%',
  options: [],
  deviceName: 'Front door',
  audience: 'everyone',
  reading,
};
const gone = { ...reading, available: false, value: null, lastKnown: { value: 78, observedAt: null } };

afterEach(() => {
  cleanup();
  state.values = [];
  state.isError = false;
  useTranslationState.setState({ language: 'en' });
});

it('shows each value by its name and names the device only when there are several', () => {
  state.values = [battery];
  const { unmount } = render(<ResourceDeviceValues resourceId={7} />);
  expect(screen.getByRole('region', { name: 'Device values' })).toHaveTextContent(/Battery\s*78 %/);
  expect(screen.queryByText('Front door')).not.toBeInTheDocument();
  unmount();
  state.values = [battery, { ...battery, id: 2, deviceName: 'Back door', audience: 'managers' }];
  render(<ResourceDeviceValues resourceId={7} />);
  expect(screen.getByText('Front door')).toBeInTheDocument();
  expect(screen.getByText('Back door')).toBeInTheDocument();
  expect(screen.getAllByText('Managers only')).toHaveLength(1);
});

it('goes on asking while there is nothing to show, so values come back after an outage', () => {
  render(<ResourceDeviceValues resourceId={7} />);
  const interval = state.options.refetchInterval as (query: object) => number | false;
  expect(interval({ state: { data: { values: [] }, dataUpdateCount: 9, status: 'success' } })).toBe(15_000);
});

it('says that a value is not available and what it was, and that the page may be out of date, in German', () => {
  useTranslationState.setState({ language: 'de' });
  state.values = [{ ...battery, reading: gone }];
  state.isError = true;
  render(<ResourceDeviceValues resourceId={7} />);
  expect(screen.getByText('Akku')).toBeInTheDocument();
  expect(screen.getByText(/zuletzt bekannt: 78 %/)).toBeInTheDocument();
  expect(screen.getByText(/womöglich veraltet/)).toBeInTheDocument();
});

it.each([
  ['/resources/7', false],
  ['/resources/8', true],
  ['/', true],
])('shows the values with the session on %s: %s', (path, isShown) => {
  state.values = [battery];
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<SessionDeviceValues resourceId={7} />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.queryByText('Battery') !== null).toBe(isShown);
});
