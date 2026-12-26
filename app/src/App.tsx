import React from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { PrefsProvider } from './lib/prefs';
import { ToastHost } from './components/ui';
import Shell from './shell/Shell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Buildings from './pages/Buildings';
import Units from './pages/Units';
import BuildingDetail from './pages/BuildingDetail';
import Tenants from './pages/Tenants';
import TenantDetail from './pages/TenantDetail';
import Payments from './pages/Payments';
import Maintenance from './pages/Maintenance';
import Messages from './pages/Messages';
import Listings from './pages/Listings';
import PublicSite from './pages/PublicSite';
import Insights from './pages/Insights';
import Assistant from './pages/Assistant';
import SettingsPage from './pages/Settings';
import InvoicePrint from './pages/InvoicePrint';
import Requests from './pages/Requests';

function ProtectedPlain() {
  const { session, loading } = useAuth();
  if (loading) return <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', fontSize: 14 }}>جاري التحميل…</div>;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function Protected() {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--muted)', fontSize: 14 }}>
        جاري التحميل…
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <Shell />;
}

export default function App() {
  return (
    <PrefsProvider>
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/site" element={<PublicSite />} />
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedPlain />}>
            <Route path="/invoice/:id" element={<InvoicePrint />} />
          </Route>
          <Route element={<Protected />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/buildings" element={<Buildings />} />
            <Route path="/units" element={<Units />} />
            <Route path="/buildings/:id" element={<BuildingDetail />} />
            <Route path="/tenants" element={<Tenants />} />
            <Route path="/tenants/:id" element={<TenantDetail />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/listings" element={<Listings />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
      <ToastHost />
    </AuthProvider>
    </PrefsProvider>
  );
}
