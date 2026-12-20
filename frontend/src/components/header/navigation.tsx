import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import {
  Wrench,
  User as UserIcon,
  Menu,
  X,
  ArrowRight,
  LogOut,
  History,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../routes/PublicRoute';

export const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionNavigation = (sectionId?: 'services' | 'how-it-works') => {
    setMobileOpen(false);

    if (location.pathname === '/') {
      if (!sectionId) {
        if (location.hash) {
          navigate('/');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const targetEl = document.getElementById(sectionId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    navigate(sectionId ? `/#${sectionId}` : '/');
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
  };

  const dashboardPath = user ? getRoleHomePath(user.role) : '/';
  const isDashboardActive = user ? location.pathname === dashboardPath : false;

  return (
    <nav className="w-full">
      <div className="px-4 sm:px-6 h-16 max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Brand + Desktop Links */}
        <div className="flex items-center gap-6 lg:gap-9">
          <button
            type="button"
            onClick={() => handleSectionNavigation()}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-center text-[#047857] group-hover:bg-[#047857] group-hover:text-white transition-colors shadow-sm">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-[#0F172A]">
              Near<span className="text-[#047857]">You</span>
            </span>
          </button>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => handleSectionNavigation()}
              className={`transition-colors hover:text-[#047857] ${
                location.pathname === '/' && !location.hash ? 'text-[#047857] font-semibold' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleSectionNavigation('services')}
              className={`transition-colors hover:text-[#047857] ${
                location.pathname === '/' && location.hash === '#services'
                  ? 'text-[#047857] font-semibold'
                  : ''
              }`}
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleSectionNavigation('how-it-works')}
              className={`transition-colors hover:text-[#047857] ${
                location.pathname === '/' && location.hash === '#how-it-works'
                  ? 'text-[#047857] font-semibold'
                  : ''
              }`}
            >
              How It Works
            </button>
          </div>
        </div>

        {/* Right: Context-Aware Auth Actions + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {user ? (
            <div className="hidden md:flex items-center gap-2">
              {user.role === 'customer' && (
                <>
                  <Link to="/customer/history">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-1.5 text-xs rounded-xl ${
                        location.pathname === '/customer/history'
                          ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                          : 'text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5]'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>History</span>
                    </Button>
                  </Link>
                  <Link to="/customer/profile">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-1.5 text-xs rounded-xl ${
                        location.pathname === '/customer/profile'
                          ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                          : 'text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5]'
                      }`}
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>{user.full_name?.split(' ')[0] || 'Profile'}</span>
                    </Button>
                  </Link>
                </>
              )}

              {user.role === 'mechanic' && (
                <>
                  <Link to="/mechanic/history">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-1.5 text-xs rounded-xl ${
                        location.pathname === '/mechanic/history'
                          ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                          : 'text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5]'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Job History</span>
                    </Button>
                  </Link>
                  <Link to="/mechanic/profile">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-1.5 text-xs rounded-xl ${
                        location.pathname === '/mechanic/profile'
                          ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                          : 'text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5]'
                      }`}
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>{user.mechanic_profile?.garage_name || user.full_name?.split(' ')[0] || 'Profile'}</span>
                    </Button>
                  </Link>
                </>
              )}

              {user.role === 'admin' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0F172A] text-white mr-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{user.email || 'Admin'}</span>
                </span>
              )}

              <Link to={dashboardPath}>
                <Button
                  size="sm"
                  className={`gap-1.5 text-xs font-semibold rounded-xl shadow-sm ${
                    isDashboardActive
                      ? 'bg-[#065F46] text-white'
                      : 'bg-[#047857] hover:bg-[#065F46] text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Button>
              </Link>

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="gap-1.5 text-xs rounded-xl border-slate-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </Button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="font-semibold text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5] rounded-xl"
                >
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  size="sm"
                  className="bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl shadow-sm"
                >
                  Register
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50 transition"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-1 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => handleSectionNavigation()}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleSectionNavigation('services')}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleSectionNavigation('how-it-works')}
              className="text-left px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              How It Works
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full justify-center gap-2 bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl">
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Button>
                </Link>

                {user.role === 'customer' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/customer/history" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full gap-1.5 text-xs rounded-xl border-slate-200">
                        <History className="w-3.5 h-3.5" />
                        History
                      </Button>
                    </Link>
                    <Link to="/customer/profile" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full gap-1.5 text-xs rounded-xl border-slate-200">
                        <UserIcon className="w-3.5 h-3.5" />
                        Profile
                      </Button>
                    </Link>
                  </div>
                )}

                {user.role === 'mechanic' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/mechanic/history" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full gap-1.5 text-xs rounded-xl border-slate-200">
                        <History className="w-3.5 h-3.5" />
                        Job History
                      </Button>
                    </Link>
                    <Link to="/mechanic/profile" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full gap-1.5 text-xs rounded-xl border-slate-200">
                        <UserIcon className="w-3.5 h-3.5" />
                        Garage Profile
                      </Button>
                    </Link>
                  </div>
                )}

                <Button
                  variant="outline"
                  onClick={handleLogout}
                  className="w-full justify-center gap-2 text-rose-600 border-rose-200 hover:bg-rose-50 font-semibold rounded-xl"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button
                    variant="outline"
                    className="w-full border-slate-200 text-[#0F172A] font-semibold rounded-xl"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl gap-1">
                    Register <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
