import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { api } from '../api';

const NAV = [
  { to: '/', label: 'الرئيسية', icon: '🏠' },
  { to: '/calendar', label: 'التقويم', icon: '📅' },
  { to: '/employees', label: 'الموظفين', icon: '👥' },
  { to: '/advances', label: 'السلف', icon: '💰' },
  { to: '/settlements', label: 'التسوية', icon: '📊' },
  { to: '/reports', label: 'التقارير', icon: '📄' },
  { to: '/settings', label: 'الإعدادات', icon: '⚙️' },
];

const MOBILE_NAV = [
  { to: '/', label: 'الرئيسية', icon: '🏠' },
  { to: '/calendar', label: 'التقويم', icon: '📅' },
  { to: '/advances', label: 'السلف', icon: '💰' },
  { to: '/reports', label: 'التقارير', icon: '📄' },
  { to: '/settings', label: 'المزيد', icon: '⚙️' },
];

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sync, setSync] = useState({ local: false, cloud: false });

  useEffect(() => {
    api.syncStatus().then(setSync).catch(() => {});
  }, []);

  return (
    <div className="app-layout">
      <button className="mobile-menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="القائمة">
        ☰
      </button>

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">🏭 أجور المصنع</div>
        <nav>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
              end={item.to === '/'}
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sync-status">
          <div>
            <span className={`sync-dot ${sync.local ? 'online' : 'offline'}`} />
            قاعدة محلية
          </div>
          <div style={{ marginTop: 4 }}>
            <span className={`sync-dot ${sync.cloud ? 'online' : 'offline'}`} />
            MongoDB Atlas
          </div>
        </div>
      </aside>

      <main className="main-content">{children}</main>

      <nav className="mobile-bottom-nav">
        {MOBILE_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `bottom-nav-link ${isActive ? 'active' : ''}`}
            end={item.to === '/'}
          >
            <span className="bottom-nav-icon">{item.icon}</span>
            <span className="bottom-nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
