import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Zap } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F19] relative overflow-hidden">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-accent-500/20 blur-3xl" />

      {/* Left Brand Showcase (Desktop) */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 relative flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-[#101836] to-[#1a1238] text-white border-r border-white/10">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo size="md" />
          </Link>
        </div>

        <div className="space-y-8 max-w-md">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-brand-200">
            <Sparkles className="w-3.5 h-3.5 text-accent-400" />
            Next-Gen Real-Time Workspace
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Fast, fluid messaging built for teams & communities.
          </h1>
          <p className="text-slate-300 leading-relaxed">
            Experience instant Socket.IO delivery, group channels, rich media sharing, and
            live presence indicators inside one sleek interface.
          </p>

          <div className="space-y-4 pt-2">
            {[
              {
                icon: Zap,
                title: 'Sub-second Delivery',
                desc: 'Live typing indicators, read receipts, and instant reactions.',
              },
              {
                icon: ShieldCheck,
                title: 'JWT & Bcrypt Security',
                desc: 'Protected sessions, user blocking, and role-based admin controls.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/5 border border-white/10"
                >
                  <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">{item.title}</h4>
                    <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} CHATWAVE Platform. Crafted with MERN & Socket.IO.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 relative z-10 overflow-y-auto">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <Logo size="sm" />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                {subtitle}
              </p>
            )}
          </div>
          {children}
        </div>

        <div className="text-center text-xs text-slate-400">
          <Link to="/" className="hover:text-brand-500 transition">
            ← Back to CHATWAVE Home
          </Link>
        </div>
      </div>
    </div>
  );
}
