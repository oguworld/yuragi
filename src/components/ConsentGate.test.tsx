import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { patchSettings } from '../db/settings';
import { ConsentGate } from './ConsentGate';

beforeEach(async () => {
  await db.settings.clear();
});

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/consent', element: <div>consent-screen</div> },
      { element: <ConsentGate />, children: [{ path: '/', element: <div>home-screen</div> }] },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
}

describe('ConsentGate', () => {
  it('redirects to /consent when consent has not been accepted', async () => {
    renderAt('/');
    expect(await screen.findByText('consent-screen')).toBeInTheDocument();
    expect(screen.queryByText('home-screen')).not.toBeInTheDocument();
  });

  it('renders the protected route once consent has been accepted', async () => {
    await patchSettings({ consentAcceptedAt: Date.now() });
    renderAt('/');
    expect(await screen.findByText('home-screen')).toBeInTheDocument();
  });
});
