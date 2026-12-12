import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Admin email/username and password are required');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await adminLogin({ identifier: identifier.trim(), password, rememberMe: true });
      toast.success('Admin session authenticated');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unauthorized admin credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Admin Portal"
      subtitle="Authorized administrators only. Monitor platform health & users."
    >
      <div className="mb-5 p-3.5 rounded-2xl bg-accent-500/10 border border-accent-500/20 flex items-center gap-3 text-xs text-accent-700 dark:text-accent-300">
        <ShieldCheck className="w-5 h-5 shrink-0 text-accent-500" />
        <span>
          Protected administrative gateway. Standard user accounts cannot access this portal.
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Admin Email or Username
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@chatwave.app"
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Admin Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              required
              className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-2xl gradient-bg text-white font-bold text-sm shadow-glow hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          {submitting ? 'Verifying Admin...' : 'Access Admin Dashboard'}
        </button>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2">
          Not an administrator?{' '}
          <Link to="/login" className="font-bold text-brand-500 hover:underline">
            Standard User Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
