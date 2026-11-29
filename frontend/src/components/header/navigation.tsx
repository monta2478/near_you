import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Wrench, PhoneCall, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../routes/PublicRoute';

export const Navigation: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="px-6 h-16 border-b bg-white/80 backdrop-blur-md sticky top-0 z-40">
      <div className="flex flex-row justify-between items-center h-full max-w-7xl mx-auto">
        <div className="flex flex-row gap-x-10 items-center">
          <Link to="/" className="flex items-center gap-2 font-bold text-2xl text-primary">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Wrench className="w-5 h-5 text-blue-600" />
            </div>
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              NearYou
            </span>
          </Link>
          <div className="hidden md:flex flex-row gap-x-6 text-sm font-medium">
            <Link className="transition-colors hover:text-blue-600 text-foreground/80" to="/">
              Home
            </Link>
            <a className="transition-colors hover:text-blue-600 text-foreground/80" href="#services">
              Services
            </a>
            <a className="transition-colors hover:text-blue-600 text-foreground/80" href="#emergency">
              Emergency
            </a>
          </div>
        </div>

        <div className="flex flex-row gap-x-3 items-center">
          <Button variant="outline" size="sm" className="hidden sm:inline-flex items-center gap-1.5 border-slate-200">
            <PhoneCall className="w-4 h-4 text-emerald-600" />
            <span>24/7 Helpline</span>
          </Button>

          {user ? (
            <Link to={getRoleHomePath(user.role)}>
              <Button size="sm" className="gap-1.5 bg-blue-600 hover:bg-blue-700 font-semibold">
                <UserIcon className="w-4 h-4" />
                <span>Dashboard</span>
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" className="font-semibold text-slate-700">
                  Sign In
                </Button>
              </Link>
              <Link to="/register/mechanic">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 font-semibold shadow-sm">
                  Join as Mechanic
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navigation;
