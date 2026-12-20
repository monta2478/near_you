import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import {
  Wrench,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  MapPin,
  Clock,
  User,
} from 'lucide-react';
import { getRoleHomePath } from '../../routes/PublicRoute';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<'customer' | 'mechanic'>('customer');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!phone.trim()) {
      setErrorMessage('Please enter your phone number.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);

    try {
      const user = await login({
        phone: phone.trim(),
        password,
        role: selectedRole,
      });
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err: any) {
      const message =
        err.response?.data?.error?.message ||
        'Unable to log in. Please check your credentials and try again.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-dot-grid flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xl shadow-slate-900/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Emerald Accent Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#047857] via-[#065F46] to-slate-900 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10 space-y-6">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <div className="w-10 h-10 bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl flex items-center justify-center text-white">
                  <Wrench className="w-5 h-5" />
                </div>
                <span className="font-display font-extrabold text-2xl tracking-tight text-white">
                  NearYou
                </span>
              </Link>

              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-emerald-100 border border-white/15 mb-3">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F97316] animate-pulse" />
                  24/7 Roadside Network
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                  Welcome back to faster roadside rescue.
                </h1>
                <p className="mt-2 text-sm text-emerald-100/85 leading-relaxed">
                  Sign in to request immediate assistance, manage live mechanic dispatches, or review verifications.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-emerald-50">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>5 km GPS matching with nearest workshops</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Admin-verified National ID mechanics</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-orange-300 shrink-0" />
                <span>90-second rapid response guarantee</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Sign in to your account
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                Enter your registered phone number and password below.
              </p>
            </div>

            {/* Role Selector Toggle */}
            <div className="mb-6">
              <span className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1.5">
                Sign In As
              </span>
              <div
                role="tablist"
                aria-label="Sign in role"
                className="grid grid-cols-2 gap-2 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedRole === 'customer'}
                  onClick={() => setSelectedRole('customer')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs transition ${
                    selectedRole === 'customer'
                      ? 'bg-[#047857] text-white font-bold shadow-sm'
                      : 'font-semibold text-[#475569] hover:text-[#047857] hover:bg-white'
                  }`}
                >
                  <User className="w-4 h-4" />
                  Customer
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedRole === 'mechanic'}
                  onClick={() => setSelectedRole('mechanic')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs transition ${
                    selectedRole === 'mechanic'
                      ? 'bg-[#047857] text-white font-bold shadow-sm'
                      : 'font-semibold text-[#475569] hover:text-[#047857] hover:bg-white'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  Mechanic
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-700 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#0F172A] uppercase tracking-wider">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#047857] hover:text-[#065F46] transition"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0F172A]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 bg-[#047857] hover:bg-[#065F46] text-white font-semibold rounded-xl shadow-md shadow-emerald-900/10"
              >
                {isLoading
                  ? 'Signing in...'
                  : selectedRole === 'mechanic'
                  ? 'Sign In as Mechanic'
                  : 'Sign In as Customer'}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-[#475569]">
              Don't have an account?{' '}
              <Link
                to="/register/customer"
                className="font-semibold text-[#F97316] hover:text-[#EA580C]"
              >
                Create a free Customer account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
