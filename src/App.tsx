import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ConsentGate } from './components/ConsentGate';
import { Consent } from './routes/Consent';
import { Home } from './routes/Home';
import { Record } from './routes/Record';
import { Report } from './routes/Report';
import { Review } from './routes/Review';
import { Settings } from './routes/Settings';
import './styles/layout.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/consent" element={<Consent />} />
        <Route element={<ConsentGate />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<Home />} />
            <Route path="/record" element={<Record />} />
            <Route path="/review" element={<Review />} />
            <Route path="/report" element={<Report />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
