import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ban,
  CheckCircle2,
  Eye,
  LogOut,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import ThemeToggle from '../components/ThemeToggle';
import { AdminCardsSkeleton } from '../components/Skeletons';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatLastSeen } from '../utils/formatters';

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await adminService.getDashboard();
      setStats(res.stats);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin statistics');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await adminService.getUsers({
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 220);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleToggleBlock = async (targetUser) => {
    setBusyId(targetUser._id);
    try {
      const nextBlocked = !targetUser.isBlocked;
      const res = await adminService.updateUserStatus(targetUser._id, nextBlocked);
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? res.user : u))
      );
      if (selectedUser?._id === targetUser._id) {
        setSelectedUser(res.user);
      }
      toast.success(
        nextBlocked ? `${targetUser.name} has been blocked` : `${targetUser.name} unblocked`
      );
      loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Could not update user status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (
      !window.confirm(
        `Permanently delete account "${targetUser.name}" (@${targetUser.username})?`
      )
    ) {
      return;
    }
    setBusyId(targetUser._id);
    try {
      await adminService.deleteUser(targetUser._id);
      setUsers((prev) => prev.filter((u) => u._id !== targetUser._id));
      if (selectedUser?._id === targetUser._id) setSelectedUser(null);
      toast.success('Account deleted');
      loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Could not delete account');
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const statCards = [
    {
      label: 'Total Registered Users',
      value: stats?.totalUsers ?? 0,
      icon: Users,
      accent: 'from-brand-500 to-indigo-600',
    },
    {
      label: 'Active Online Users',
      value: stats?.activeUsers ?? 0,
      icon: Activity,
      accent: 'from-emerald-500 to-teal-600',
    },
    {
      label: 'Total Conversations',
      value: stats?.totalConversations ?? 0,
      icon: MessagesSquare,
      accent: 'from-indigo-500 to-accent-600',
    },
    {
      label: 'Total Messages Sent',
      value: stats?.totalMessages ?? 0,
      icon: MessageSquare,
      accent: 'from-sky-500 to-brand-600',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-[#0F1524]/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-500/15 text-accent-600 dark:text-accent-400 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/chat"
              className="px-4 py-2 rounded-xl bg-brand-500/10 hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <MessageCircle className="w-4 h-4" />
              Open Chat App
            </Link>
            <ThemeToggle />
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
              <Avatar src={user?.profilePicture} name={user?.name} size="sm" />
              <span className="text-xs font-bold">{user?.name}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 rounded-xl text-rose-500 hover:bg-rose-500/10 transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Platform Overview & User Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor live metrics, inspect accounts, and moderate platform activity.
          </p>
        </div>

        {/* Stat Cards */}
        {loadingStats ? (
          <AdminCardsSkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-soft flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {card.label}
                    </p>
                    <p className="text-3xl font-extrabold mt-2 tracking-tight">
                      {card.value.toLocaleString()}
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-lg`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Secondary Statistics Strip */}
        {stats && (
          <div className="grid sm:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Group Chats</span>
              <span className="text-lg font-extrabold text-brand-500">
                {stats.groupChats ?? 0}
              </span>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Blocked Accounts</span>
              <span className="text-lg font-extrabold text-rose-500">
                {stats.blockedUsers ?? 0}
              </span>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                New Users (Last 7d)
              </span>
              <span className="text-lg font-extrabold text-emerald-500">
                +{stats.newUsersLast7Days ?? 0}
              </span>
            </div>
          </div>
        )}

        {/* User Management Table */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">Registered Users</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage permissions, block abusive accounts, or view user details.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, @username, email..."
                  className="pl-10 pr-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 w-60"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
                <option value="online">Online Now</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3.5 px-6">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Presence</th>
                  <th className="py-3.5 px-4">Account Status</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Loading registered accounts...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = u._id === user?._id;
                    return (
                      <tr
                        key={u._id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={u.profilePicture}
                              name={u.name}
                              size="sm"
                              isOnline={u.isOnline}
                            />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">
                                {u.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                @{u.username} · {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                              u.role === 'admin'
                                ? 'bg-accent-500/15 text-accent-500'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {u.isOnline ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-500 font-semibold">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Online
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              {formatLastSeen(u.lastSeen)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {u.isBlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-500 text-xs font-bold">
                              <Ban className="w-3 h-3" /> Blocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedUser(u)}
                              title="View user details"
                              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-500 transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {!isSelf && u.role !== 'admin' && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === u._id}
                                  onClick={() => handleToggleBlock(u)}
                                  title={u.isBlocked ? 'Unblock user' : 'Block user'}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                                    u.isBlocked
                                      ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                                      : 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20'
                                  }`}
                                >
                                  {u.isBlocked ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === u._id}
                                  onClick={() => handleDeleteUser(u)}
                                  title="Delete account"
                                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* User Detail Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">User Details</h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <Avatar
                src={selectedUser.profilePicture}
                name={selectedUser.name}
                size="xl"
                isOnline={selectedUser.isOnline}
              />
              <h4 className="text-xl font-bold mt-3">{selectedUser.name}</h4>
              <p className="text-sm text-brand-500 font-semibold">
                @{selectedUser.username}
              </p>
              <p className="text-xs text-slate-500 mt-1">{selectedUser.email}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Bio</span>
                <span className="font-medium text-right max-w-[220px]">
                  {selectedUser.bio || 'No bio set'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="font-bold uppercase">{selectedUser.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={`font-bold ${
                    selectedUser.isBlocked ? 'text-rose-500' : 'text-emerald-500'
                  }`}
                >
                  {selectedUser.isBlocked ? 'Blocked' : 'Active'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Joined</span>
                <span className="font-medium">
                  {new Date(selectedUser.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
