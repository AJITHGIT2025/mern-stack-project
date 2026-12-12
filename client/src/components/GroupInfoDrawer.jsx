import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  LogOut,
  Plus,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';
import { conversationService } from '../services/conversationService';
import { useDebounce } from '../hooks/useDebounce';

export default function GroupInfoDrawer({
  conversation,
  isOpen,
  onClose,
  onConversationUpdated,
  onConversationRemoved,
}) {
  const { user } = useAuth();
  const { isUserOnline } = useSocket();
  const { toast } = useToast();

  const [editingName, setEditingName] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(searchQuery, 250);

  useEffect(() => {
    if (conversation) {
      setGroupName(conversation.groupName || '');
    }
  }, [conversation]);

  useEffect(() => {
    if (!showAddMember) return;
    let active = true;
    userService
      .searchUsers(debouncedSearch)
      .then((res) => {
        if (!active) return;
        const memberIds = new Set(
          (conversation?.participants || []).map((p) => p._id || p)
        );
        setSearchResults((res.users || []).filter((u) => !memberIds.has(u._id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showAddMember, debouncedSearch, conversation?.participants]);

  if (!isOpen || !conversation) return null;

  const adminId = conversation.groupAdmin?._id || conversation.groupAdmin;
  const isGroupAdmin = adminId === user?._id;
  const participants = conversation.participants || [];
  const onlineCount = participants.filter(
    (p) => isUserOnline(p._id) || p.isOnline
  ).length;

  const handleRename = async () => {
    if (!groupName.trim()) return;
    setBusy(true);
    try {
      const res = await conversationService.updateConversation(conversation._id, {
        groupName: groupName.trim(),
      });
      onConversationUpdated?.(res.conversation);
      setEditingName(false);
      toast.success('Group name updated');
    } catch (err) {
      toast.error(err.message || 'Could not update group');
    } finally {
      setBusy(false);
    }
  };

  const handlePictureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('groupPicture', file);
      const res = await conversationService.updateConversation(conversation._id, formData);
      onConversationUpdated?.(res.conversation);
      toast.success('Group picture updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update picture');
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (targetUserId) => {
    setBusy(true);
    try {
      const res = await conversationService.addMember(conversation._id, targetUserId);
      onConversationUpdated?.(res.conversation);
      toast.success('Member added to group');
    } catch (err) {
      toast.error(err.message || 'Could not add member');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (targetUserId) => {
    setBusy(true);
    try {
      const res = await conversationService.removeMember(conversation._id, targetUserId);
      if (targetUserId === user._id) {
        onConversationRemoved?.(conversation._id);
        onClose();
        toast.info('You left the group');
      } else {
        onConversationUpdated?.(res.conversation);
        toast.success('Member removed');
      }
    } catch (err) {
      toast.error(err.message || 'Could not remove member');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm('Delete this group conversation permanently?')) return;
    setBusy(true);
    try {
      await conversationService.deleteConversation(conversation._id);
      onConversationRemoved?.(conversation._id);
      onClose();
      toast.success('Group deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete group');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full sm:w-80 lg:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] h-full flex flex-col shrink-0 animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-white">Group Info</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Group Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3">
            <Avatar
              src={conversation.groupPicture}
              name={conversation.groupName}
              size="xl"
              isGroup
            />
            {isGroupAdmin && (
              <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full gradient-bg text-white flex items-center justify-center cursor-pointer shadow-lg hover:opacity-90">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePictureUpload}
                />
              </label>
            )}
          </div>

          {editingName ? (
            <div className="flex items-center gap-2 w-full max-w-xs mt-1">
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleRename}
                className="p-2 rounded-xl gradient-bg text-white"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                {conversation.groupName}
              </h4>
              {isGroupAdmin && (
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="text-xs font-semibold text-brand-500 hover:underline"
                >
                  Edit
                </button>
              )}
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {participants.length} members ·{' '}
            <span className="text-emerald-500 font-semibold">{onlineCount} online</span>
          </p>
        </div>

        {/* Add Members */}
        {isGroupAdmin && (
          <div>
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-brand-500/10 hover:bg-brand-500/15 text-brand-600 dark:text-brand-400 text-sm font-semibold transition"
            >
              <UserPlus className="w-4 h-4" />
              {showAddMember ? 'Hide Add Member' : 'Add Member'}
            </button>

            {showAddMember && (
              <div className="mt-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search user to add..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-2">
                      No users available to add
                    </p>
                  ) : (
                    searchResults.map((u) => (
                      <div
                        key={u._id}
                        className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar src={u.profilePicture} name={u.name} size="xs" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {u.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              @{u.username}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleAddMember(u._id)}
                          className="p-1.5 rounded-lg bg-brand-500 text-white hover:bg-brand-600"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Members List */}
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Members ({participants.length})
          </h5>
          <div className="space-y-1.5">
            {participants.map((member) => {
              const online = isUserOnline(member._id) || member.isOnline;
              const isMemberAdmin = member._id === adminId;
              const isSelf = member._id === user?._id;
              return (
                <div
                  key={member._id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={member.profilePicture}
                      name={member.name}
                      size="sm"
                      isOnline={online}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {isSelf ? 'You' : member.name}
                        </p>
                        {isMemberAdmin && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                            <Crown className="w-2.5 h-2.5" /> Admin
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        @{member.username} · {online ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>

                  {isGroupAdmin && !isSelf && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveMember(member._id)}
                      title="Remove member"
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 transition"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => handleRemoveMember(user._id)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Leave Group
        </button>
        {isGroupAdmin && (
          <button
            type="button"
            disabled={busy}
            onClick={handleDeleteGroup}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <Trash2 className="w-4 h-4" />
            Delete Group
          </button>
        )}
      </div>
    </div>
  );
}
