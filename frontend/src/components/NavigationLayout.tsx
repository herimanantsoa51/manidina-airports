// src/components/NavigationLayout.tsx
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Map, BarChart3, Search, Network, Menu, Plane, Info, X, Database, Route, Linkedin, RadioTower } from 'lucide-react';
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

const WELCOME_SEEN_KEY = 'manidina_aviation_welcome_seen_v5';

export function NavigationLayout({ children }: NavigationLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      if (!localStorage.getItem(WELCOME_SEEN_KEY)) {
        setWelcomeOpen(true);
      }
    } catch {
      setWelcomeOpen(true);
    }
  }, []);

  const closeWelcome = () => {
    try {
      localStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // The presentation can still be closed if storage is unavailable.
    }
    setWelcomeOpen(false);
  };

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

      {/* Persistent mini sidebar */}
      <nav className="mini-sidebar" aria-label="Main navigation">
        <button
          type="button"
          className="mini-sidebar-logo"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open the Manidina Aviation menu"
          title="Manidina Aviation"
        >
          <Plane size={24} strokeWidth={2.5} />
        </button>
        <div className="mini-sidebar-items">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.path === location.pathname;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`mini-nav-item ${isActive ? 'active' : ''}`}
                aria-label={item.label}
                title={item.label}
              >
                <Icon size={21} strokeWidth={2} />
              </Link>
            );
          })}
        </div>
        <div className="mini-sidebar-actions">
          <button
            type="button"
            className="mini-nav-item"
            onClick={() => setWelcomeOpen(true)}
            aria-label="About Manidina Aviation"
            title="About"
          >
            <Info size={21} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="mini-nav-item"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            title="Menu"
          >
            <Menu size={21} strokeWidth={2} />
          </button>
        </div>
      </nav>

      {/* Sidebar Modal */}
      <aside className={`nav-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Plane size={24} color="#ffffff" strokeWidth={2.5} />
          </div>
          <div className="sidebar-brand">
            <div className="brand-title">MANIDINA AVIATION</div>
            <div className="brand-subtitle">Centralized aviation intelligence</div>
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

      {welcomeOpen && (
        <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
          <section className="welcome-card">
            <button type="button" className="welcome-close" onClick={closeWelcome} aria-label="Close presentation">
              <X size={20} />
            </button>
            <div className="welcome-eyebrow"><Plane size={18} /> Welcome to</div>
            <h1 id="welcome-title">Manidina Aviation</h1>
            <p className="welcome-lead">
              A global aviation dataset merged from multiple open sources, including
              Kaggle files, OurAirports and OpenFlights: 410,526 aviation records covering
              airports, air routes, airlines, runways, frequencies, navigation aids,
              waypoints and aircraft across 250 countries and 7 continents.
            </p>
            <div className="welcome-stats">
              <div><strong>84,014</strong><span>airports</span></div>
              <div><strong>67,631</strong><span>routes</span></div>
              <div><strong>6,162</strong><span>airlines</span></div>
              <div><strong>51,043</strong><span>waypoints</span></div>
              <div><strong>11,010</strong><span>navigation aids</span></div>
              <div><strong>30,168</strong><span>frequencies</span></div>
              <div><strong>47,215</strong><span>runways</span></div>
              <div><strong>298</strong><span>aircraft types</span></div>
              <div><strong>250</strong><span>countries</span></div>
              <div><strong>3,941</strong><span>regions</span></div>
              <div><strong>15,595</strong><span>airport comments</span></div>
              <div><strong>93,199</strong><span>route-aircraft links</span></div>
            </div>
            <div className="welcome-breakdown" aria-label="Airport breakdown">
              <span><strong>489</strong> large airports</span>
              <span><strong>4,902</strong> medium airports</span>
              <span><strong>42,432</strong> small airports</span>
              <span><strong>22,154</strong> heliports</span>
              <span><strong>1,236</strong> seaplane bases</span>
              <span><strong>58</strong> balloonports</span>
              <span><strong>12,743</strong> closed airports</span>
              <span><strong>4,584</strong> with scheduled service</span>
            </div>
            <div className="welcome-features">
              <span><Map size={17} /> Interactive world map</span>
              <span><Search size={17} /> Search by name, city, IATA or ICAO</span>
              <span><RadioTower size={17} /> Navigation aids and frequencies</span>
              <span><Route size={17} /> Routes and shortest paths</span>
              <span><Plane size={17} /> Runways and aircraft data</span>
              <span><Database size={17} /> Explorable aviation dataset</span>
            </div>
            <div className="welcome-actions">
              <button type="button" className="welcome-primary" onClick={closeWelcome}>
                Explore the map
              </button>
              <button
                type="button"
                className="welcome-secondary"
                onClick={() => { closeWelcome(); navigate('/explorer'); }}
              >
                View the data
              </button>
            </div>
            <p className="welcome-creator">
              Built by Christian HERIMANANTSOA
              <a href="https://www.linkedin.com/in/christian-manidina" target="_blank" rel="noreferrer">
                <Linkedin size={16} /> LinkedIn
              </a>
            </p>
          </section>
        </div>
      )}

      {/* Main Content - Full Screen */}
      <div className="nav-main">
        <main className="nav-content">
          {children}
        </main>
      </div>
    </div>
  );
}