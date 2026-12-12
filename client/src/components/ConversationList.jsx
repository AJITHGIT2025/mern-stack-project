import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  MessageSquarePlus,
  MoreVertical,
  Pin,
  PinOff,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import Avatar from './Avatar';
import { ConversationListSkeleton } from './Skeletons';
import EmptyState from './EmptyState';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatChatTime } from '../utils/formatters';

export default function ConversationList({
  conversations = [],
  loading = false,
  selectedId,
  filter = 'all',
  onSelectFilter,
  onSelectConversation,
  onOpenNewChat,
  onOpenNewGroup,
  onTogglePin,
  onToggleArchive,
  onDeleteConversation,
}) {
  const { user } = useAuth();
  const { isUserOnline, typingMap } = useSocket();
  const [search, setSearch] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);

  const getConversationMeta = (conv) => {
    if (conv.isGroupChat) {
      const anyOnline = (conv.participants || []).some(
        (p) => p._id !== user?._id && (isUserOnline(p._id) || p.isOnline)
      );
      return {
        title: conv.groupName || 'Unnamed Group',
        subtitle: `@group · ${conv.participants?.length || 0} members`,
        avatar: conv.groupPicture,
        isOnline: anyOnline,
        isGroup: true,
      };
    }

    const partner = (conv.participants || []).find((p) => p._id !== user?._id) || {};
    return {
      title: partner.name || 'Deleted User',
      subtitle: partner.username ? `@${partner.username}` : '',
      avatar: partner.profilePicture,
      isOnline: isUserOnline(partner._id) || Boolean(partner.isOnline),
      isGroup: false,
      partner,
    };
  };

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .filter((conv) => {
        const isArchived = (conv.archivedBy || []).includes(user?._id);
        if (filter === 'archived') {
          if (!isArchived) return false;
        } else if (isArchived) {
          return false;
        }

        if (filter === 'groups' && !conv.isGroupChat) return false;
        if (filter === 'unread' && !(conv.unreadCount > 0)) return false;

        if (!q) return true;
        const meta = getConversationMeta(conv);
        const lastText = conv.lastMessage?.content || '';
        return (
          meta.title.toLowerCase().includes(q) ||
          meta.subtitle.toLowerCase().includes(q) ||
          lastText.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aPinned = (a.pinnedBy || []).includes(user?._id) ? 1 : 0;
        const bPinned = (b.pinnedBy || []).includes(user?._id) ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        const aTime = new Date(a.lastMessage?.createdAt || a.updatedAt || a.createdAt).getTime();
        const bTime = new Date(b.lastMessage?.createdAt || b.updatedAt || b.createdAt).getTime();
        return bTime - aTime;
      });
  }, [conversations, filter, search, user?._id, isUserOnline]);

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' },
    { id: 'groups', label: 'Groups' },
    { id: 'archived', label: 'Archived' },
  ];

  const getLastMessagePreview = (conv) => {
    const typingList = typingMap[conv._id] || [];
    if (typingList.length > 0) {
      return (
        <span className="text-brand-500 dark:text-brand-400 font-semibold italic">
          {typingList[0].name?.split(' ')[0]} is typing...
        </span>
      );
    }

    const msg = conv.lastMessage;
    if (!msg) return <span className="italic text-slate-400">No messages yet</span>;
    if (msg.isDeleted) return <span className="italic text-slate-400">Message deleted</span>;

    const senderPrefix =
      conv.isGroupChat && msg.sender?.name
        ? `${msg.sender._id === user?._id ? 'You' : msg.sender.name.split(' ')[0]}: `
        : msg.sender?._id === user?._id
        ? 'You: '
        : '';

    if (msg.messageType === 'image') return `${senderPrefix}📷 Photo`;
    if (msg.messageType === 'file') return `${senderPrefix}📎 Attachment`;
    return `${senderPrefix}${msg.content || ''}`;
  };

  return (
    <section className="w-full md:w-80 lg:w-96 shrink-0 h-full flex flex-col bg-slate-50/70 dark:bg-[#0B0F19] border-r border-slate-200/80 dark:border-slate-800/80">
      {/* Header */}
      <div className="p-4 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Messages
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filteredConversations.length} conversation
              {filteredConversations.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenNewGroup}
              title="New Group"
              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-500/50 hover:text-brand-500 transition shadow-sm"
            >
              <Users className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenNewChat}
              title="New Chat"
              className="p-2.5 rounded-xl gradient-bg text-white shadow-glow hover:opacity-95 transition"
            >
              <MessageSquarePlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Conversations */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations or @username..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                filter === tab.id
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-3 pb-20 md:pb-4 space-y-1">
        {loading ? (
          <ConversationListSkeleton />
        ) : filteredConversations.length === 0 ? (
          <EmptyState
            title={
              filter === 'archived'
                ? 'No archived chats'
                : filter === 'unread'
                ? 'All caught up!'
                : 'No conversations found'
            }
            description={
              search
                ? 'Try a different name or start a new chat with a registered user.'
                : 'Click the new chat button above to start messaging in real time.'
            }
            action={
              filter !== 'archived' && (
                <button
                  type="button"
                  onClick={onOpenNewChat}
                  className="px-4 py-2 rounded-xl gradient-bg text-white text-xs font-semibold shadow-glow"
                >
                  Start a Chat
                </button>
              )
            }
          />
        ) : (
          filteredConversations.map((conv) => {
            const meta = getConversationMeta(conv);
            const isSelected = selectedId === conv._id;
            const isPinned = (conv.pinnedBy || []).includes(user?._id);
            const isArchived = (conv.archivedBy || []).includes(user?._id);
            const unread = conv.unreadCount || 0;

            return (
              <div
                key={conv._id}
                onClick={() => {
                  setMenuOpenId(null);
                  onSelectConversation(conv);
                }}
                className={`group relative flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-brand-500/15 via-indigo-500/10 to-accent-500/10 border border-brand-500/30 shadow-sm'
                    : 'hover:bg-white dark:hover:bg-slate-900/80 border border-transparent'
                }`}
              >
                <Avatar
                  src={meta.avatar}
                  name={meta.title}
                  size="md"
                  isOnline={meta.isOnline}
                  isGroup={meta.isGroup}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {meta.title}
                      </p>
                      {isPinned && (
                        <Pin className="w-3 h-3 text-brand-500 shrink-0 rotate-45" />
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 shrink-0">
                      {formatChatTime(
                        conv.lastMessage?.createdAt || conv.updatedAt || conv.createdAt
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {getLastMessagePreview(conv)}
                    </p>
                    {unread > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full gradient-bg text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </div>
                </div>

                {/* Context Menu Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpenId((prev) => (prev === conv._id ? null : conv._id));
                  }}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 transition"
                  aria-label="Conversation actions"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {menuOpenId === conv._id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-3 top-12 z-20 w-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 animate-slide-up"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenId(null);
                        onTogglePin?.(conv._id);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      {isPinned ? 'Unpin Chat' : 'Pin Chat'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenId(null);
                        onToggleArchive?.(conv._id);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {isArchived ? (
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                      {isArchived ? 'Unarchive' : 'Archive Chat'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenId(null);
                        onDeleteConversation?.(conv._id);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Chat
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
