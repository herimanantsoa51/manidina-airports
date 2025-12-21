// src/components/NavigationLayout.tsx
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Map, BarChart3, Search, Network, Menu, Plane } from 'lucide-react';
import '../styles/NavigationLayout.css';

interface NavigationLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  description: string;
}

export function NavigationLayout({ children }: NavigationLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems: NavItem[] = [
    { path: '/', label: 'Map View', icon: Map, description: 'Interactive Aviation Map' },
    { path: '/dashboard', label: 'Dashboard', icon: BarChart3, description: 'Analytics & Insights' },
    { path: '/explorer', label: 'Data Explorer', icon: Search, description: 'Search & Browse' },
    { path: '/graphs', label: 'Graph Theory', icon: Network, description: 'Route Optimization' }
  ];

  const handleOverlayClick = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="nav-layout">
      {/* Overlay */}
      <div 
        className={`nav-overlay ${sidebarOpen ? 'visible' : ''}`}
        onClick={handleOverlayClick}
      />

      {/* Toggle Button - Fixed */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="toggle-button"
      >
        <Menu size={22} />
      </button>

      {/* Sidebar Modal */}
      <aside className={`nav-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Plane size={24} color="#ffffff" strokeWidth={2.5} />
          </div>
          <div className="sidebar-brand">
            <div className="brand-title">AVIATION</div>
            <div className="brand-subtitle">Control System</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.path === location.pathname;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={20} strokeWidth={2} />
                <div className="nav-item-content">
                  <div className="nav-item-label">{item.label}</div>
                  <div className="nav-item-description">{item.description}</div>
                </div>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content - Full Screen */}
      <div className="nav-main">
        <main className="nav-content">
          {children}
        </main>
      </div>
    </div>
  );
}