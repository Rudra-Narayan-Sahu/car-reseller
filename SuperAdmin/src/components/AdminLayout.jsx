import {
  Bell,
  Car,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Percent,
  ScrollText,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getAdminInitials } from '../utils/formatters.js';
import { BrandLogo } from './BrandLogo.jsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/cars', label: 'Manage Cars', icon: Car },
  { to: '/discounts', label: 'Discounts', icon: Percent },
  { to: '/showroom-queries', label: 'Showroom Queries', icon: ClipboardList },
  { to: '/inquiries', label: 'WhatsApp Inquiries', icon: MessageSquare },
  { to: '/logs', label: 'Logs', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({ title, breadcrumb, searchValue = '', onSearchChange = null, children }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const marketplaceUrl = import.meta.env.VITE_USER_APP_URL || 'http://localhost:5173';

  async function handleLogout() {
    await logout(false);
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-canvas text-on-surface">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/55 z-30 lg:hidden"
        />
      )}

      <aside
        aria-label="Admin Navigation"
        className={`fixed lg:sticky top-0 left-0 z-40 w-64 h-screen bg-surface border-r border-outline flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="px-6 py-4 bg-[#0B2559] text-white border-b border-white/10 flex items-center justify-between gap-2">
            <Link to="/dashboard" className="inline-flex items-center gap-2.5">
              <BrandLogo size="md" />
              <div className="flex flex-col">
                <span className="font-headline text-sm font-extrabold text-white leading-tight tracking-tight">
                  M/S MAHAVEER MOTORS
                </span>
                <span className="text-[11px] font-medium text-slate-300">SuperAdmin Portal</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1 rounded-lg text-slate-200 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 flex flex-col gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#0B2559] text-white border-l-4 border-[#E63918]'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FACC15]' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-outline">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13px] font-medium text-error hover:bg-error-container transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-surface border-b border-outline px-3.5 sm:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-outline bg-surface-canvas text-on-surface shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <nav aria-label="Breadcrumb" className="hidden min-[380px]:flex items-center gap-1.5 text-xs text-on-surface-variant truncate">
                <span>Dashboard</span>
                {breadcrumb && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-on-surface font-medium truncate">{breadcrumb}</span>
                  </>
                )}
              </nav>
              <h1 className="font-headline text-base sm:text-xl font-semibold text-on-surface truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onSearchChange && (
              <div className="hidden md:flex items-center relative">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Quick search car..."
                  className="w-60 rounded-full border border-outline-strong bg-surface-canvas pl-10 pr-4 py-1.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            )}

            <Link
              to="/inquiries"
              aria-label="View WhatsApp inquiries"
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-canvas border border-outline flex items-center justify-center text-on-surface hover:border-brand-orange transition-colors shrink-0"
            >
              <Bell className="w-4 h-4" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 sm:gap-2 p-1 sm:pl-1.5 sm:pr-3 sm:py-1.5 rounded-full bg-surface-canvas border border-outline hover:border-outline-strong transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center">
                  {getAdminInitials(admin?.fullName)}
                </span>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-on-surface leading-tight">
                    {admin?.fullName || 'Super Admin'}
                  </span>
                  <span className="text-[11px] text-on-surface-variant leading-tight">
                    {admin?.role === 'SUPER_ADMIN' ? 'Super Admin' : admin?.role}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-on-surface-variant" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface border border-outline rounded-2xl shadow-lg py-1.5 z-30">
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="block px-4 py-2 text-sm text-on-surface hover:bg-surface-container"
                  >
                    Security &amp; Password
                  </Link>
                  <a
                    href={marketplaceUrl}
                    onClick={() => setProfileOpen(false)}
                    className="block px-4 py-2 text-sm text-on-surface hover:bg-surface-container"
                  >
                    View Marketplace
                  </a>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-error hover:bg-error-container cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
