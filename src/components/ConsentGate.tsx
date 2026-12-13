import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, Outlet } from 'react-router-dom';
import { getSettings } from '../db/settings';

export function ConsentGate() {
  const settings = useLiveQuery(() => getSettings(), []);

  if (settings === undefined) return null;
  if (!settings.consentAcceptedAt) return <Navigate to="/consent" replace />;
  return <Outlet />;
}
