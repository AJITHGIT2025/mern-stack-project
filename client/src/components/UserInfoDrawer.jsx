import { useState } from 'react';
import { Ban, Mail, ShieldAlert, Trash2, UserCheck, X } from 'lucide-react';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';
import { conversationService } from '../services/conversationService';
import { formatLastSeen } from '../utils/formatters';

export default function UserInfoDrawer({
  partner,
  conversation,
  isOpen,
  onClose,
  onConversationRemoved,
}) {
  const { user, updateUserState } = useAuth();
  const { isUserOnline } = useSocket();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  if (!isOpen || !partner) return null;

  const online = isUserOnline(partner._id) || partner.isOnline;
  const blockedIds = (user?.blockedUsers || []).map((id) => id._id || id);
  const isBlocked = blockedIds.includes(partner._id);

  const handleToggleBlock = async () => {
    setBusy(true);
    try {
      const res = await userService.toggleBlockUser(partner._id);
      updateUserState({ blockedUsers: res.blockedUsers });
      toast.info(res.blocked ? `Blocked ${partner.name}` : `Unblocked ${partner.name}`);
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!conversation?._id) return;
    if (!window.confirm('Delete this conversation and its messages from your view?')) return;
    setBusy(true);
    try {
      await conversationService.deleteConversation(conversation._id);
      onConversationRemoved?.(conversation._id);
      onClose();
      toast.success('Conversation deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete conversation');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full sm:w-80 lg:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] h-full flex flex-col shrink-0 animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-white">Contact Info</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex flex-col items-center text-center">
          <Avatar
            src={partner.profilePicture}
            name={partner.name}
            size="xl"
            isOnline={online}
          />
          <h4 className="text-lg font-bold text-slate-900 dark:text-white mt-4">
            {partner.name}
          </h4>
          <p className="text-sm text-brand-500 font-medium">@{partner.username}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {online ? 'Active now' : formatLastSeen(partner.lastSeen)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              About / Bio
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {partner.bio || 'Hey there! I am using CHATWAVE.'}
            </p>
          </div>
          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Mail className="w-4 h-4 text-brand-500" />
            <span className="truncate">{partner.email}</span>
          </div>
        </div>

        {isBlocked && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            You have blocked this user. Unblock them to send or receive messages.
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleToggleBlock}
          className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold transition ${
            isBlocked
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/15'
          }`}
        >
          {isBlocked ? <UserCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
          {isBlocked ? 'Unblock User' : 'Block User'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleDeleteChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
        >
          <Trash2 className="w-4 h-4" />
          Delete Conversation
        </button>
      </div>
    </div>
  );
}
