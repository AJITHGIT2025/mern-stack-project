import { useEffect, useState } from 'react';
import { MessageSquarePlus, Search, X } from 'lucide-react';
import Avatar from './Avatar';
import { useDebounce } from '../hooks/useDebounce';
import { userService } from '../services/userService';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';

export default function NewChatModal({ isOpen, onClose, onStartChat }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startingId, setStartingId] = useState(null);
  const debouncedQuery = useDebounce(query, 250);
  const { isUserOnline } = useSocket();
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await userService.searchUsers(debouncedQuery);
        if (active) setUsers(res.users || []);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load users');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchUsers();
    return () => {
      active = false;
    };
  }, [isOpen, debouncedQuery]);

  if (!isOpen) return null;

  const handleSelect = async (targetUser) => {
    setStartingId(targetUser._id);
    try {
      await onStartChat(targetUser);
      onClose();
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Start New Conversation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search registered users by name, username, or email
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search @username or email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto p-3 space-y-1">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Searching users...</div>
          ) : users.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matching users found.
            </div>
          ) : (
            users.map((u) => {
              const online = isUserOnline(u._id) || u.isOnline;
              return (
                <button
                  key={u._id}
                  type="button"
                  disabled={startingId === u._id}
                  onClick={() => handleSelect(u)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={u.profilePicture} name={u.name} size="md" isOnline={online} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {u.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{u.username} · {u.email}
                      </p>
                    </div>
                  </div>
                  <span className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0">
                    <MessageSquarePlus className="w-4 h-4" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
