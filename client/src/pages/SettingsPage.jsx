import { useState } from 'react';
import { Bell, Moon, Shield, Sun, UserCheck, Volume2, VolumeX } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Avatar from '../components/Avatar';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';

export default function SettingsPage() {
  const { isDark, setTheme } = useTheme();
  const { soundEnabled, setSoundEnabled } = useSocket();
  const { user, updateUserState } = useAuth();
  const { toast } = useToast();

  const [desktopNotify, setDesktopNotify] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const [unblockingId, setUnblockingId] = useState(null);

  const handleToggleDesktopNotifications = async () => {
    if (typeof Notification === 'undefined') {
      toast.warning('Desktop notifications are not supported in this browser');
      return;
    }
    if (Notification.permission === 'granted') {
      setDesktopNotify((v) => !v);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setDesktopNotify(true);
      toast.success('Desktop notifications enabled');
    } else {
      toast.error('Notification permission denied by browser');
    }
  };

  const handleUnblock = async (targetId) => {
    setUnblockingId(targetId);
    try {
      const res = await userService.toggleBlockUser(targetId);
      updateUserState({ blockedUsers: res.blockedUsers });
      toast.success('User unblocked');
    } catch (err) {
      toast.error(err.message || 'Could not unblock user');
    } finally {
      setUnblockingId(null);
    }
  };

  const blockedUsers = user?.blockedUsers || [];

  return (
    <DashboardLayout activeNav="settings">
      <div className="flex-1 overflow-y-auto p-6 sm:p-10 pb-24">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Settings
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Customize appearance, sound alerts, and privacy controls.
            </p>
          </div>

          {/* Appearance */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Appearance
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition ${
                  !isDark
                    ? 'border-brand-500 bg-brand-500/5'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    Light Mode
                  </p>
                  <p className="text-xs text-slate-500">Clean crisp daytime palette</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition ${
                  isDark
                    ? 'border-brand-500 bg-brand-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    Dark Mode
                  </p>
                  <p className="text-xs text-slate-500">Deep midnight slate theme</p>
                </div>
              </button>
            </div>
          </div>

          {/* Notifications & Sound */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Notifications & Sounds
            </h2>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                  {soundEnabled ? (
                    <Volume2 className="w-5 h-5" />
                  ) : (
                    <VolumeX className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Message Sound Alerts
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Play a soft chime when new messages arrive
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition ${
                  soundEnabled ? 'gradient-bg' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-500/15 text-accent-500 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Browser Push Notifications
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Show desktop alerts when CHATWAVE is in the background
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleDesktopNotifications}
                className={`w-12 h-7 rounded-full p-1 transition ${
                  desktopNotify ? 'gradient-bg' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    desktopNotify ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Blocked Users */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Blocked Contacts ({blockedUsers.length})
              </h2>
            </div>

            {blockedUsers.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                You haven’t blocked any users.
              </p>
            ) : (
              <div className="space-y-2">
                {blockedUsers.map((b) => {
                  const id = b._id || b;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar src={b.profilePicture} name={b.name || 'User'} size="sm" />
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {b.name || 'Blocked User'}
                          </p>
                          {b.username && (
                            <p className="text-xs text-slate-500">@{b.username}</p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={unblockingId === id}
                        onClick={() => handleUnblock(id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20 transition"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
