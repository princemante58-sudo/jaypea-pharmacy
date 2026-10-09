import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { APP_NAME } from '../config';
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

function initialsOf(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pharmacyName, setPharmacyName] = useState(APP_NAME);

  useEffect(() => {
    api.get('/settings')
      .then((res) => { if (res.data?.pharmacy_name) setPharmacyName(res.data.pharmacy_name); })
      .catch(() => {});
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : '??';

  function renderLink(item) {
    return (
      <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar-dark-link ${isActive ? 'active' : ''}`}>
        <item.icon size={17} />
        {item.label}
      </NavLink>
    );
  }

  return (
    <div className="sidebar-dark">
      <div className="sidebar-dark-brand">
        <div className="sidebar-dark-brand-icon">{initialsOf(pharmacyName)}</div>
        <div className="sidebar-dark-brand-text">{pharmacyName}</div>
      </div>

      <nav className="sidebar-dark-nav">
        {user?.role === 'BOSS' ? (
          <>
            {BOSS_OPERATIONS.map(renderLink)}
            <div className="sidebar-dark-section-label">Management</div>
            {BOSS_MANAGEMENT.map(renderLink)}
          </>
        ) : (
          WORKER_NAV.map(renderLink)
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
