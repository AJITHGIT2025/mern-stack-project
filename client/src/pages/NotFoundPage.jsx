import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Logo from '../components/Logo';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0B0F19] px-6 text-center relative overflow-hidden">
      <div className="pointer-events-none absolute w-96 h-96 rounded-full bg-brand-500/15 blur-3xl" />

      <div className="mb-8">
        <Logo size="lg" />
      </div>

      <div className="w-20 h-20 rounded-3xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-500 mb-6">
        <Compass className="w-10 h-10" />
      </div>

      <h1 className="text-6xl font-extrabold gradient-text mb-3">404</h1>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
        Channel Not Found
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-8">
        The wave you are looking for doesn’t exist or may have been moved. Let’s take you
        back to your workspace.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/chat"
          className="px-6 py-3 rounded-2xl gradient-bg text-white font-semibold text-sm shadow-glow hover:opacity-95 transition inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Go to Messages
        </Link>
        <Link
          to="/"
          className="px-6 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:border-brand-500/40 transition"
        >
          Home Page
        </Link>
      </div>
    </div>
  );
}
