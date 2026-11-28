import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, LogIn, LogOut, User, Car, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useTheme } from '../../context/ThemeContext.js';
import { siteConfig } from '../../config/site.js';

export const Navbar: React.FC = () => {
  const { user, profile, isDriver, isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showHeader, setShowHeader] = useState(true);
  const lastScrollY = useRef(0);
  const menuRef = useRef<HTMLDivElement>(null);

  // Hide on scroll-down, show on scroll-up
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > 100 && currentScrollY > lastScrollY.current) {
        setShowHeader(false); // scrolling down
      } else {
        setShowHeader(true); // scrolling up
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change or Esc key
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-transform duration-200 ${
        showHeader ? 'translate-y-0' : '-translate-y-full'
      } bg-brand-card/95 dark:bg-brand-card/95 backdrop-blur-sm border-b border-brand-border`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-2.5 min-h-[44px] min-w-[44px]"
            aria-label={`${siteConfig.name} Home`}
          >
            <img
              src="/logo.svg"
              alt="CampusConnect Transit Pin Logo"
              className="w-7 h-7"
            />
            <span className="font-semibold text-base tracking-tight text-brand-text">
              Campus<span className="text-brand-primary">Connect</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1" aria-label="Main Navigation">
            {siteConfig.nav.map((item) => {
              // Hide Create Pool if not signed in or not driver
              if (item.href === '/create-pool' && (!user || !isDriver)) return null;
              // Hide Demo & GPS if not admin
              if (item.href === '/demo' && (!user || !isAdmin)) return null;

              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`px-2.5 py-1.5 rounded-md text-xs transition-colors min-h-[44px] flex items-center ${
                    isActive
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/60 font-normal'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons (Theme Toggle, Auth) */}
          <div className="flex items-center space-x-1.5">
            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/60 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-brand-text-muted" />
              )}
            </button>

            {/* User Menu / Sign In */}
            {user ? (
              <div className="flex items-center space-x-1.5">
                <Link
                  to="/dashboard"
                  className="hidden sm:flex items-center space-x-2 px-2.5 py-1 rounded-md bg-brand-surface text-brand-text text-xs font-medium hover:bg-brand-surface/80 border border-brand-border transition-colors min-h-[44px]"
                  title={user.email || 'User Profile'}
                >
                  <User className="w-3.5 h-3.5 text-brand-primary" />
                  <span className="truncate max-w-[120px]">
                    {profile?.full_name?.split(' ')[0] || 'User'}
                  </span>
                  {isAdmin && (
                    <span className="bg-brand-danger/10 text-brand-danger border border-brand-danger/20 text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded">
                      Admin
                    </span>
                  )}
                  {isDriver && !isAdmin && (
                    <span className="bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded">
                      Driver
                    </span>
                  )}
                </Link>

                <button
                  onClick={signOut}
                  className="p-2 rounded-md text-brand-text-muted hover:text-brand-danger hover:bg-brand-surface/60 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Sign Out"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary-hover transition-colors min-h-[44px]"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-brand-text hover:bg-brand-surface/50 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div
          ref={menuRef}
          className="md:hidden border-b border-brand-border bg-brand-card px-4 pt-3 pb-6 space-y-1 shadow-md"
        >
          {siteConfig.nav.map((item) => {
            if (item.href === '/create-pool' && (!user || !isDriver)) return null;
            if (item.href === '/demo' && (!user || !isAdmin)) return null;

            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`block px-3 py-2 rounded-md text-sm min-h-[44px] flex items-center ${
                  isActive
                    ? 'bg-brand-primary/10 text-brand-primary font-medium'
                    : 'text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/60 font-normal'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};

export default Navbar;

