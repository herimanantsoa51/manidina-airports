// src/components/NavigationLayout.tsx
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Map, BarChart3, Search, Network, Menu, Plane, Info, X, Database, Route } from 'lucide-react';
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

const WELCOME_SEEN_KEY = 'manidina_aviation_welcome_seen_v1';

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
      <nav className="mini-sidebar" aria-label="Navigation principale">
        <button
          type="button"
          className="mini-sidebar-logo"
          onClick={() => setSidebarOpen(true)}
          aria-label="Ouvrir le menu Manidina Aviation"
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
            aria-label="Présentation de Manidina Aviation"
            title="Présentation"
          >
            <Info size={21} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="mini-nav-item"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le menu"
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
            <div className="brand-subtitle">Global aviation dataset</div>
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
            <button type="button" className="welcome-close" onClick={closeWelcome} aria-label="Fermer la présentation">
              <X size={20} />
            </button>
            <div className="welcome-eyebrow"><Plane size={18} /> Bienvenue sur</div>
            <h1 id="welcome-title">Manidina Aviation</h1>
            <p className="welcome-lead">
              Un jeu de données mondial de l’aviation, réuni sur une seule carte interactive :
              tous les aéroports, les routes aériennes, les compagnies, les pistes, les fréquences,
              les navaids, les waypoints et les avions.
            </p>
            <div className="welcome-stats">
              <div><strong>84 014</strong><span>aéroports</span></div>
              <div><strong>67 631</strong><span>routes</span></div>
              <div><strong>6 162</strong><span>compagnies</span></div>
              <div><strong>51 043</strong><span>waypoints</span></div>
            </div>
            <div className="welcome-features">
              <span><Map size={17} /> Carte mondiale</span>
              <span><Search size={17} /> Recherche par nom, ville, IATA ou ICAO</span>
              <span><Route size={17} /> Routes et plus courts chemins</span>
              <span><Database size={17} /> Données aviation explorables</span>
            </div>
            <div className="welcome-actions">
              <button type="button" className="welcome-primary" onClick={closeWelcome}>
                Explorer la carte
              </button>
              <button
                type="button"
                className="welcome-secondary"
                onClick={() => { closeWelcome(); navigate('/explorer'); }}
              >
                Voir les données
              </button>
            </div>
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