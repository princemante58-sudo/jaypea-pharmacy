import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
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

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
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
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
