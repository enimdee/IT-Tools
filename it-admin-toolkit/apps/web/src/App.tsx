import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import IpCalculatorPage from './pages/ip-calculator';
import ScannerPage from './pages/scanner';
import NetconfigPage from './pages/netconfig';
import NetutilsPage from './pages/netutils';
import ScriptsPage from './pages/scripts';
import DownloadsPage from './pages/downloads';
import ExtrasPage from './pages/extras';
import { ComingSoon } from './pages/placeholders/ComingSoon';

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/ip-calculator" replace />} />
        <Route path="/ip-calculator" element={<IpCalculatorPage />} />
        <Route path="/scanner" element={<ScannerPage />} />
        <Route path="/netconfig" element={<NetconfigPage />} />
        <Route path="/net-utils" element={<NetutilsPage />} />
        <Route path="/extras" element={<ExtrasPage />} />
        <Route path="/scripts" element={<ScriptsPage />} />
        <Route path="/downloads" element={<DownloadsPage />} />
        <Route path="/settings" element={<ComingSoon title="Settings" />} />
        <Route path="*" element={<ComingSoon title="404 — ไม่พบหน้านี้" />} />
      </Routes>
    </AppLayout>
  );
}
