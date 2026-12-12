import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCheck,
  Lock,
  MessageSquare,
  Moon,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();

  const features = [
    {
      icon: Zap,
      title: 'Instant Socket.IO Messaging',
      desc: 'Zero-refresh real-time delivery, live typing indicators, and instant message reactions.',
    },
    {
      icon: Users,
      title: 'Smart Group Channels',
      desc: 'Create groups with custom avatars, admin controls, member management, and live online counts.',
    },
    {
      icon: CheckCheck,
      title: 'Delivery & Read Receipts',
      desc: 'Know the moment your message is delivered and read with crisp status indicators.',
    },
    {
      icon: Paperclip,
      title: 'Rich Media & Documents',
      desc: 'Share high-resolution images with lightbox previews and documents seamlessly.',
    },
    {
      icon: Lock,
      title: 'JWT & Bcrypt Security',
      desc: 'Protected authentication, user blocking, password recovery, and secure logout.',
    },
    {
      icon: ShieldCheck,
      title: 'Dedicated Admin Suite',
      desc: 'Monitor platform growth, active users, conversations, and moderate accounts cleanly.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 relative overflow-hidden">
      {/* Ambient Gradients */}
      <div className="pointer-events-none absolute -top-48 left-1/4 w-[32rem] h-[32rem] rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute top-72 -right-32 w-[28rem] h-[28rem] rounded-full bg-accent-500/20 blur-3xl" />

      {/* Navbar */}
      <header className="relative z-10 max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <Link to="/">
          <Logo size="md" />
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/admin/login"
            className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
          >
            Admin
          </Link>
          {isAuthenticated ? (
            <Link
              to={isAdmin ? '/admin/dashboard' : '/chat'}
              className="px-5 py-2.5 rounded-2xl gradient-bg text-white text-sm font-semibold shadow-glow hover:opacity-95 transition inline-flex items-center gap-2"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-2xl gradient-bg text-white text-sm font-semibold shadow-glow hover:opacity-95 transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-7">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            Modern Real-Time MERN Messaging
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
            Connect on a <span className="gradient-text">faster wave</span> of conversation.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
            CHATWAVE combines the clarity of WhatsApp Web, the speed of Telegram, and the
            organized channels of Discord into one sleek, responsive workspace.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={isAuthenticated ? '/chat' : '/register'}
              className="px-7 py-3.5 rounded-2xl gradient-bg text-white font-bold shadow-glow hover:opacity-95 transition inline-flex items-center gap-2"
            >
              {isAuthenticated ? 'Launch CHATWAVE' : 'Create Free Account'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="px-7 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-white hover:border-brand-500/50 transition"
            >
              Sign In
            </Link>
          </div>

          <div className="flex items-center gap-6 pt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Real-Time Socket.IO
            </span>
            <span className="flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-accent-500" />
              Dark & Light Themes
            </span>
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-brand-500" />
              1-on-1 & Group Waves
            </span>
          </div>
        </div>

        {/* Hero Visual Preview Card */}
        <div className="relative">
          <div className="rounded-3xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white font-bold">
                  PD
                </div>
                <div>
                  <p className="text-sm font-bold">Product Design Squad</p>
                  <p className="text-xs text-emerald-500 font-semibold">4 members online</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-500 text-[11px] font-bold">
                LIVE SYNC
              </span>
            </div>

            <div className="space-y-3 py-2">
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                  AR
                </div>
                <div className="px-4 py-2.5 rounded-2xl rounded-bl-md bg-slate-100 dark:bg-slate-800 text-sm max-w-xs">
                  Just pushed the new dark mode tokens for CHATWAVE! 🎨
                </div>
              </div>

              <div className="flex justify-end">
                <div className="px-4 py-2.5 rounded-2xl rounded-br-md gradient-bg text-white text-sm max-w-xs shadow-sm">
                  Looks super crisp! Read receipts and typing indicators are live too 🚀
                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-white/80">
                    <span>10:30 AM</span>
                    <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-brand-500 font-semibold pl-9">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-500 animate-bounce [animation-delay:0.3s]" />
                </span>
                Maya is typing...
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pb-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight mb-3">
            Everything a modern messaging platform needs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Built end-to-end with MongoDB persistence, Express REST APIs, React 18, and
            real-time Socket.IO events.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/40 transition-all shadow-soft"
              >
                <div className="w-11 h-11 rounded-2xl gradient-bg text-white flex items-center justify-center mb-4 shadow-glow">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
