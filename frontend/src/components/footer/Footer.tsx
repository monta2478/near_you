import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Disc,
  BatteryCharging,
  Cpu,
  Fuel,
  Truck,
} from 'lucide-react';

const ROADSIDE_SERVICES = [
  { label: 'Flat Tire Repair', icon: Disc },
  { label: 'Battery Jumpstart', icon: BatteryCharging },
  { label: 'Engine Diagnostics', icon: Cpu },
  { label: 'Fuel Delivery', icon: Fuel },
  { label: 'Bike & Car Towing', icon: Truck },
];

export const Footer: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionNavigation = (sectionId?: 'services' | 'how-it-works') => {
    if (location.pathname === '/') {
      if (!sectionId) {
        if (location.hash) {
          navigate('/');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    navigate(sectionId ? `/#${sectionId}` : '/');
  };

  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Brand & Mission */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleSectionNavigation()}
              className="flex items-center gap-2.5 group text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:bg-[#047857] group-hover:text-white transition-colors">
                <Wrench className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-xl tracking-tight text-white">
                Near<span className="text-emerald-400">You</span>
              </span>
            </button>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Real-time roadside assistance connecting stranded drivers with nearby NID-verified garage mechanics within 5 km.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span>24/7 Active Support</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => handleSectionNavigation()}
                  className="text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleSectionNavigation('services')}
                  className="text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleSectionNavigation('how-it-works')}
                  className="text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  How It Works
                </button>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  Register
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Roadside Services */}
          <div>
            <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">
              Roadside Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              {ROADSIDE_SERVICES.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  className="flex items-center gap-2.5 text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  <Icon className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact & Coverage */}
          <div>
            <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">
              Contact & Coverage
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5 text-slate-300">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Dhaka & Nearby Highways, Bangladesh</span>
              </li>
              <li>
                <a
                  href="tel:+8801XXXXXXXXX"
                  className="flex items-center gap-2.5 text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>+880 1XXX-XXXXXX</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@nearyou.com"
                  className="flex items-center gap-2.5 text-slate-300 hover:text-emerald-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>support@nearyou.com</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-slate-300">
                <Clock className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>24/7 Roadside Dispatch</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 NearYou. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <span className="hover:text-emerald-400 transition-colors cursor-default">
              Privacy Policy
            </span>
            <span className="hover:text-emerald-400 transition-colors cursor-default">
              Terms of Service
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-emerald-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              NID Verified Network
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
