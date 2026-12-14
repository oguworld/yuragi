import { Route, RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ConsentGate } from './components/ConsentGate';
import { Breathe } from './routes/Breathe';
import { Consent } from './routes/Consent';
import { Home } from './routes/Home';
import { Record } from './routes/Record';
import { Report } from './routes/Report';
import { Review } from './routes/Review';
import { Settings } from './routes/Settings';
import './styles/layout.css';

// createBrowserRouter(データルーター)を使うのは、Record画面の離脱確認で
// useBlockerが必要なため(通常のBrowserRouterでは使えない)。
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/consent" element={<Consent />} />
      <Route element={<ConsentGate />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/record" element={<Record />} />
          <Route path="/review" element={<Review />} />
          <Route path="/report" element={<Report />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/breathe" element={<Breathe />} />
        </Route>
      </Route>
    </>,
  ),
);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
