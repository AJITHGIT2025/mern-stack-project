import { useEffect, useState } from 'react';
import { Camera, Check, Search, Users, X } from 'lucide-react';
import Avatar from './Avatar';
import { useDebounce } from '../hooks/useDebounce';
import { userService } from '../services/userService';
import { useToast } from '../context/ToastContext';

export default function CreateGroupModal({ isOpen, onClose, onCreateGroup }) {
  const [groupName, setGroupName] = useState('');
  const [groupPicture, setGroupPicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const debouncedQuery = useDebounce(query, 250);
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    userService
      .searchUsers(debouncedQuery)
      .then((res) => {
        if (active) setUsers(res.users || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, debouncedQuery]);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGroupPicture(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    if (selectedIds.length < 1) {
      toast.error('Select at least 1 member to create a group');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('groupName', groupName.trim());
      formData.append('participants', JSON.stringify(selectedIds));
      if (groupPicture) {
        formData.append('groupPicture', groupPicture);
      }
      await onCreateGroup(formData);
      setGroupName('');
      setSelectedIds([]);
      setGroupPicture(null);
      setPreviewUrl('');
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not create group');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl gradient-bg text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Create Group Chat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Collaborate with teammates, friends, or communities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <label className="relative cursor-pointer group shrink-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Group preview"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-500"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:border-brand-500 group-hover:text-brand-500 transition">
                  <Camera className="w-6 h-6" />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </label>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Group Name
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g., Product Design Squad"
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Add Members ({selectedIds.length} selected)
              </label>
            </div>
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search users to add..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>

            <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
              {users.map((u) => {
                const selected = selectedIds.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleMember(u._id)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-2xl transition ${
                      selected
                        ? 'bg-brand-500/10 border border-brand-500/30'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={u.profilePicture} name={u.name} size="sm" />
                      <div className="text-left min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {u.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">@{u.username}</p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        selected
                          ? 'bg-brand-500 border-brand-500 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-2xl text-sm font-semibold text-white gradient-bg shadow-glow hover:opacity-95 disabled:opacity-60 transition"
            >
              {submitting ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
