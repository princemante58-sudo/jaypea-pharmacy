import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, ShoppingCart, Package, Truck, Users, FileText,
  Settings, UserCog, Receipt, BarChart3, ShieldCheck, LogOut
} from 'lucide-react';

const BOSS_OPERATIONS = [
  { to: '/boss', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sales', label: 'Sales', icon: ShoppingCart },
  { to: '/medicines', label: 'Inventory', icon: Package },
  { to: '/purchases', label: 'Purchases', icon: Truck },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/prescriptions', label: 'Prescriptions', icon: FileText },
];

const BOSS_MANAGEMENT = [
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/workers', label: 'Workers', icon: UserCog },
  { to: '/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const WORKER_NAV = [
  { to: '/worker', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sales', label: 'Sales', icon: ShoppingCart },
  { to: '/medicines', label: 'Inventory', icon: Package },
  { to: '/purchases', label: 'Purchases', icon: Truck },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/prescriptions', label: 'Prescriptions', icon: FileText },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : '??';

  return (
    <div className="sidebar-dark">
      <div className="sidebar-dark-brand">
        <div className="sidebar-dark-brand-icon">JP</div>
        <div className="sidebar-dark-brand-text">JAYPEA<br />PHARMACY</div>
      </div>

      <nav className="sidebar-dark-nav">
        {user?.role === 'BOSS' ? (
          <>
            {BOSS_OPERATIONS.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar-dark-link ${isActive ? 'active' : ''}`}>
                <item.icon size={17} />
                {item.label}
              </NavLink>
            ))}
            <div className="sidebar-dark-section-label">Management</div>
            {BOSS_MANAGEMENT.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar-dark-link ${isActive ? 'active' : ''}`}>
                <item.icon size={17} />
                {item.label}
              </NavLink>
            ))}
          </>
        ) : (
          WORKER_NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar-dark-link ${isActive ? 'active' : ''}`}>
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))
        )}
      </nav>

      <div className="sidebar-dark-footer">
        <div className="sidebar-dark-avatar">{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="sidebar-dark-footer-name">{user?.username}</div>
          <div className="sidebar-dark-footer-role">{user?.role}</div>
        </div>
        <button className="sidebar-dark-logout" onClick={handleLogout} title="Log out">
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
