import {
  Archive,
  LogOut,
  MessageCircle,
  MessageSquareDot,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';

export default function LeftSidebar({
  activeNav = 'all',
  onSelectNav,
  onOpenSearch,
  unreadTotal = 0,
}) {
  const { user, logout, isAdmin } = useAuth();
  const { connected } = useSocket();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Logged out securely');
    navigate('/login');
  };

  const navItems = [
    { id: 'all', label: 'All Chats', icon: MessageCircle, badge: 0 },
    { id: 'unread', label: 'Unread Messages', icon: MessageSquareDot, badge: unreadTotal },
    { id: 'groups', label: 'Groups', icon: Users, badge: 0 },
    { id: 'archived', label: 'Archived Chats', icon: Archive, badge: 0 },
  ];

  const handleNavClick = (id) => {
    if (onSelectNav) {
      onSelectNav(id);
    } else if (id === 'groups') {
      navigate('/groups');
    } else {
      navigate(`/chat?filter=${id}`);
    }
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col justify-between w-20 lg:w-64 shrink-0 h-full bg-white dark:bg-[#0F1524] border-r border-slate-200/80 dark:border-slate-800/80 p-3 lg:p-4 select-none">
        <div className="space-y-6">
          {/* Logo + Connection Pill */}
          <div className="flex items-center justify-center lg:justify-between px-1">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="text-left focus:outline-none"
            >
              <span className="lg:hidden">
                <Logo size="sm" showText={false} />
              </span>
              <span className="hidden lg:inline-flex">
                <Logo size="sm" showText />
              </span>
            </button>
            <span
              title={connected ? 'Real-time Socket Connected' : 'Reconnecting...'}
              className={`hidden lg:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                connected
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              {connected ? 'Live' : 'Sync'}
            </span>
          </div>

          {/* Search Users Button */}
          <button
            type="button"
            onClick={() => (onOpenSearch ? onOpenSearch() : navigate('/chat?newChat=1'))}
            className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-medium transition-all"
            title="Search Users"
          >
            <Search className="w-4 h-4 text-brand-500 shrink-0" />
            <span className="hidden lg:inline truncate">Search users...</span>
          </button>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={item.label}
                  className={`w-full flex items-center justify-center lg:justify-between px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all relative ${
                    isActive
                      ? 'gradient-bg text-white shadow-glow'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="hidden lg:inline">{item.label}</span>
                  </div>
                  {item.badge > 0 && (
                    <span
                      className={`hidden lg:inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                        isActive
                          ? 'bg-white text-brand-600'
                          : 'bg-brand-500 text-white'
                      }`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                  {item.badge > 0 && (
                    <span className="lg:hidden absolute top-1.5 right-2 w-2 h-2 rounded-full bg-accent-500" />
                  )}
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-slate-200/70 dark:border-slate-800/80 space-y-1.5">
              <button
                type="button"
                onClick={() => navigate('/settings')}
                title="Settings"
                className={`w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                  activeNav === 'settings'
                    ? 'gradient-bg text-white shadow-glow'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Settings className="w-5 h-5 shrink-0" />
                <span className="hidden lg:inline">Settings</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/dashboard')}
                  title="Admin Dashboard"
                  className={`w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                    activeNav === 'admin'
                      ? 'gradient-bg text-white shadow-glow'
                      : 'text-accent-600 dark:text-accent-400 hover:bg-accent-500/10'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span className="hidden lg:inline">Admin Panel</span>
                </button>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom User Profile & Actions */}
        <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800/80">
          <div className="flex items-center justify-center lg:justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 min-w-0 p-1.5 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition flex-1 text-left"
              title="View Profile"
            >
              <Avatar
                src={user?.profilePicture}
                name={user?.name}
                size="sm"
                isOnline
              />
              <div className="hidden lg:block min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  @{user?.username}
                </p>
              </div>
            </button>
            <div className="hidden lg:block">
              <ThemeToggle />
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-all"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden lg:inline">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0F1524]/95 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 flex items-center justify-around py-2 px-2">
        <button
          type="button"
          onClick={() => handleNavClick('all')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            activeNav === 'all' ? 'text-brand-500' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          Chats
        </button>
        <button
          type="button"
          onClick={() => handleNavClick('groups')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            activeNav === 'groups' ? 'text-brand-500' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Users className="w-5 h-5" />
          Groups
        </button>
        <button
          type="button"
          onClick={() => (onOpenSearch ? onOpenSearch() : navigate('/chat?newChat=1'))}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold text-slate-500 dark:text-slate-400"
        >
          <Search className="w-5 h-5" />
          Search
        </button>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            activeNav === 'profile' ? 'text-brand-500' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Avatar src={user?.profilePicture} name={user?.name} size="xs" />
          Profile
        </button>
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            activeNav === 'settings' ? 'text-brand-500' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          Settings
        </button>
      </nav>
    </>
  );
}
