import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import api from './services/api';
import Login from './pages/Login';
import Setup from './pages/Setup';
import BossDashboard from './pages/BossDashboard';
import WorkerDashboard from './pages/WorkerDashboard';
import Medicines from './pages/Medicines';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Suppliers from './pages/Suppliers';
import Customers from './pages/Customers';
import Invoice from './pages/Invoice';
import Settings from './pages/Settings';
import Workers from './pages/Workers';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import AuditLogs from './pages/AuditLogs';
import Prescriptions from './pages/Prescriptions';

function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes({ needsSetup }) {
  return (
    <Routes>
      <Route path="/setup" element={<Setup />} />
      <Route path="/login" element={needsSetup ? <Navigate to="/setup" replace /> : <Login />} />
      <Route path="/boss" element={
        <ProtectedRoute allowedRoles={['BOSS']}><BossDashboard /></ProtectedRoute>
      } />
      <Route path="/worker" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><WorkerDashboard /></ProtectedRoute>
      } />
      <Route path="/medicines" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Medicines /></ProtectedRoute>
      } />
      <Route path="/sales" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Sales /></ProtectedRoute>
      } />
      <Route path="/purchases" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Purchases /></ProtectedRoute>
      } />
      <Route path="/suppliers" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Suppliers /></ProtectedRoute>
      } />
      <Route path="/customers" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Customers /></ProtectedRoute>
      } />
      <Route path="/invoice/:saleId" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Invoice /></ProtectedRoute>
      } />
      <Route path="/settings" element={
        <ProtectedRoute allowedRoles={['BOSS']}><Settings /></ProtectedRoute>
      } />
      <Route path="/workers" element={
        <ProtectedRoute allowedRoles={['BOSS']}><Workers /></ProtectedRoute>
      } />
      <Route path="/expenses" element={
        <ProtectedRoute allowedRoles={['BOSS']}><Expenses /></ProtectedRoute>
      } />
      <Route path="/reports" element={
        <ProtectedRoute allowedRoles={['BOSS']}><Reports /></ProtectedRoute>
      } />
      <Route path="/audit-logs" element={
        <ProtectedRoute allowedRoles={['BOSS']}><AuditLogs /></ProtectedRoute>
      } />
      <Route path="/prescriptions" element={
        <ProtectedRoute allowedRoles={['BOSS', 'WORKER']}><Prescriptions /></ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to={needsSetup ? '/setup' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    api.get('/setup/status')
      .then((res) => setNeedsSetup(!!res.data.needsSetup))
      .catch(() => setNeedsSetup(false))
      .finally(() => setChecked(true));
  }, []);

  if (!checked) {
    return <div style={{ minHeight: '100vh', background: 'var(--dark-bg)' }} />;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes needsSetup={needsSetup} />
      </AuthProvider>
    </BrowserRouter>
  );
}
