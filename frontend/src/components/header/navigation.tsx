import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Wrench, AlertCircle, User as UserIcon, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../routes/PublicRoute';

export const Navigation: React.FC = () => {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const emergencyLink = user ? getRoleHomePath(user.role) : '/register/customer';

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="px-4 sm:px-6 h-16 max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Brand + Desktop Links */}
        <div className="flex items-center gap-8 lg:gap-10">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-emerald-200 flex items-center justify-center text-[#047857] group-hover:bg-[#047857] group-hover:text-white transition-colors shadow-sm">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-[#0F172A]">
              Near<span className="text-[#047857]">You</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <Link className="transition-colors hover:text-[#047857]" to="/">
              Home
            </Link>
            <a className="transition-colors hover:text-[#047857]" href="#services">
              Services
            </a>
            <a className="transition-colors hover:text-[#047857]" href="#how-it-works">
              How It Works
            </a>
          </div>
        </div>

        {/* Right: Actions + Mobile Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to={emergencyLink}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFF7ED] text-[#EA580C] border border-orange-200 hover:bg-orange-100 transition-colors"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F97316] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F97316]" />
            </span>
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Emergency SOS</span>
          </Link>

          {user ? (
            <Link to={getRoleHomePath(user.role)}>
              <Button
                size="sm"
                className="gap-1.5 bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl shadow-sm"
              >
                <UserIcon className="w-4 h-4" />
                <span>Dashboard</span>
              </Button>
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="font-semibold text-[#0F172A] hover:text-[#047857] hover:bg-[#ECFDF5] rounded-xl"
                >
                  Sign In
                </Button>
              </Link>
              <Link to="/register/mechanic">
                <Button
                  size="sm"
                  className="bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl shadow-sm"
                >
                  Join as Mechanic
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
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              Home
            </Link>
            <a
              href="#services"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              Services
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#047857]"
            >
              How It Works
            </a>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <Link to={emergencyLink} onClick={() => setMobileOpen(false)}>
              <Button className="w-full justify-center gap-2 bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold rounded-xl">
                <AlertCircle className="w-4 h-4" />
                Emergency SOS Request
              </Button>
            </Link>

            {user ? (
              <Link to={getRoleHomePath(user.role)} onClick={() => setMobileOpen(false)}>
                <Button className="w-full justify-center gap-2 bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl">
                  <UserIcon className="w-4 h-4" />
                  Go to Dashboard
                </Button>
              </Link>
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
                <Link to="/register/mechanic" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl gap-1">
                    Mechanic <ArrowRight className="w-3.5 h-3.5" />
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
