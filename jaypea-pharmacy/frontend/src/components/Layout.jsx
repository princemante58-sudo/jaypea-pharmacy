import Sidebar from './Sidebar';
import { Bell } from 'lucide-react';

export default function Layout({ title, subtitle, children }) {
  return (
    <div className="app-shell-dark">
      <Sidebar />
      <div className="main-area">
        <div className="top-header-light">
          <div>
            <div className="top-header-title">{title}</div>
            {subtitle && <div className="top-header-subtitle">{subtitle}</div>}
          </div>
          <div className="top-header-right">
            <div className="top-header-bell">
              <Bell size={18} />
              <div className="top-header-bell-dot" />
            </div>
          </div>
        </div>
        <div className="main-dark-content">
          {children}
        </div>
      </div>
    </div>
  );
}
