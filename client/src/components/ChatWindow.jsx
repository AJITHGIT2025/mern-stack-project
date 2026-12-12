import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Download,
  Edit3,
  FileText,
  Info,
  MessageCircle,
  Paperclip,
  Phone,
  Reply,
  Search,
  Send,
  Smile,
  SmilePlus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import Avatar from './Avatar';
import EmptyState from './EmptyState';
import EmojiPickerPopover from './EmojiPickerPopover';
import ImageLightbox from './ImageLightbox';
import { MessageListSkeleton } from './Skeletons';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { messageService } from '../services/messageService';
import { resolveAssetUrl } from '../services/api';
import {
  formatDateDivider,
  formatFileSize,
  formatLastSeen,
  formatMessageTime,
} from '../utils/formatters';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

export default function ChatWindow({
  conversation,
  onBack,
  onToggleInfo,
  onMessageSent,
  onOpenNewChat,
}) {
  const { user } = useAuth();
  const { socket, isUserOnline, typingMap, initiateCall } = useSocket();
  const { toast } = useToast();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [sending, setSending] = useState(false);

  const [showEmoji, setShowEmoji] = useState(false);
  const [reactMenuId, setReactMenuId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);

  const [showSearchBar, setShowSearchBar] = useState(false);
  const [inChatSearch, setInChatSearch] = useState('');

  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const conversationId = conversation?._id;

  const partner = useMemo(() => {
    if (!conversation || conversation.isGroupChat) return null;
    return (conversation.participants || []).find((p) => p._id !== user?._id) || null;
  }, [conversation, user?._id]);

  const blockedIds = (user?.blockedUsers || []).map((b) => b._id || b);
  const isPartnerBlocked = partner ? blockedIds.includes(partner._id) : false;

  const fetchMessages = useCallback(
    async (pageNum = 1, appendOlder = false) => {
      if (!conversationId) return;
      if (appendOlder) setLoadingMore(true);
      else setLoading(true);

      const prevHeight = scrollRef.current?.scrollHeight || 0;

      try {
        const res = await messageService.getMessages(conversationId, {
          page: pageNum,
          limit: 30,
        });
        const fetched = res.messages || [];
        setHasMore(Boolean(res.hasMore));
        setPage(pageNum);

        if (appendOlder) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m._id));
            const uniqueOlder = fetched.filter((m) => !existingIds.has(m._id));
            return [...uniqueOlder, ...prev];
          });
          requestAnimationFrame(() => {
            if (scrollRef.current) {
              scrollRef.current.scrollTop = scrollRef.current.scrollHeight - prevHeight;
            }
          });
        } else {
          setMessages(fetched);
          requestAnimationFrame(() => {
            bottomRef.current?.scrollIntoView({ behavior: 'auto' });
          });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load messages');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [conversationId]
  );

  // Join conversation room & load messages when conversation changes
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    setReplyTo(null);
    setEditingMsg(null);
    setText('');
    setFiles([]);
    setShowSearchBar(false);
    setInChatSearch('');

    fetchMessages(1, false);
    messageService.markConversationRead(conversationId).catch(() => {});

    if (socket) {
      socket.emit('conversation:join', { conversationId });
      socket.emit('message:read', { conversationId });
    }

    return () => {
      if (socket) {
        socket.emit('conversation:leave', { conversationId });
      }
    };
  }, [conversationId, socket, fetchMessages]);

  // Real-time socket message listeners for active conversation
  useEffect(() => {
    if (!socket || !conversationId) return;

    const handleNewMessage = ({ message }) => {
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });

      if (message.sender?._id !== user?._id) {
        messageService.markConversationRead(conversationId).catch(() => {});
        socket.emit('message:read', { conversationId });
      }
    };

    const handleUpdatedMessage = ({ message }) => {
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => prev.map((m) => (m._id === message._id ? message : m)));
    };

    const handleDeletedMessage = ({ messageId, conversationId: cid, mode, userId }) => {
      if (cid !== conversationId) return;
      if (mode === 'me' && userId === user?._id) {
        setMessages((prev) => prev.filter((m) => m._id !== messageId));
      } else if (mode === 'everyone') {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === messageId
              ? { ...m, isDeleted: true, content: '', attachments: [] }
              : m
          )
        );
      }
    };

    const handleReadReceipt = ({ conversationId: cid, userId }) => {
      if (cid !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) => {
          const readBy = m.readBy || [];
          if (readBy.some((id) => (id._id || id) === userId)) return m;
          return { ...m, readBy: [...readBy, userId] };
        })
      );
    };

    const handleDeliveredReceipt = ({ conversationId: cid, userId }) => {
      if (cid !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) => {
          const deliveredTo = m.deliveredTo || [];
          if (deliveredTo.some((id) => (id._id || id) === userId)) return m;
          return { ...m, deliveredTo: [...deliveredTo, userId] };
        })
      );
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:updated', handleUpdatedMessage);
    socket.on('message:deleted', handleDeletedMessage);
    socket.on('messages:read', handleReadReceipt);
    socket.on('messages:delivered', handleDeliveredReceipt);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:updated', handleUpdatedMessage);
      socket.off('message:deleted', handleDeletedMessage);
      socket.off('messages:read', handleReadReceipt);
      socket.off('messages:delivered', handleDeliveredReceipt);
    };
  }, [socket, conversationId, user?._id]);

  const handleScroll = () => {
    if (!scrollRef.current || loadingMore || !hasMore) return;
    if (scrollRef.current.scrollTop < 60) {
      fetchMessages(page + 1, true);
    }
  };

  const emitStopTyping = useCallback(() => {
    if (socket && conversationId && isTypingRef.current) {
      isTypingRef.current = false;
      socket.emit('typing:stop', { conversationId });
    }
  }, [socket, conversationId]);

  const handleInputChange = (e) => {
    setText(e.target.value);
    if (!socket || !conversationId || editingMsg) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing:start', { conversationId });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping();
    }, 1800);
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!conversationId || sending) return;
    const trimmed = text.trim();

    if (editingMsg) {
      if (!trimmed) return;
      setSending(true);
      try {
        const res = await messageService.editMessage(editingMsg._id, trimmed);
        setMessages((prev) =>
          prev.map((m) => (m._id === res.message._id ? res.message : m))
        );
        setEditingMsg(null);
        setText('');
      } catch (err) {
        toast.error(err.message || 'Could not edit message');
      } finally {
        setSending(false);
      }
      return;
    }

    if (!trimmed && files.length === 0) return;
    if (isPartnerBlocked) {
      toast.error('Unblock this user before sending messages');
      return;
    }

    emitStopTyping();
    setSending(true);

    try {
      let res;
      if (files.length > 0) {
        const formData = new FormData();
        formData.append('conversationId', conversationId);
        if (trimmed) formData.append('content', trimmed);
        if (replyTo?._id) formData.append('replyTo', replyTo._id);
        files.forEach((f) => formData.append('attachments', f));
        res = await messageService.sendMessage(formData);
      } else {
        res = await messageService.sendMessage({
          conversationId,
          content: trimmed,
          replyTo: replyTo?._id || null,
        });
      }

      setMessages((prev) => {
        if (prev.some((m) => m._id === res.message._id)) return prev;
        return [...prev, res.message];
      });
      setText('');
      setFiles([]);
      setReplyTo(null);
      setShowEmoji(false);
      onMessageSent?.(res.message);

      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    } catch (err) {
      toast.error(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (msg, mode = 'everyone') => {
    try {
      await messageService.deleteMessage(msg._id, mode);
      if (mode === 'me') {
        setMessages((prev) => prev.filter((m) => m._id !== msg._id));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === msg._id
              ? { ...m, isDeleted: true, content: '', attachments: [] }
              : m
          )
        );
      }
    } catch (err) {
      toast.error(err.message || 'Could not delete message');
    }
  };

  const handleReact = async (msgId, emoji) => {
    setReactMenuId(null);
    try {
      const res = await messageService.reactMessage(msgId, emoji);
      setMessages((prev) =>
        prev.map((m) => (m._id === res.message._id ? res.message : m))
      );
    } catch (err) {
      toast.error(err.message || 'Reaction failed');
    }
  };

  const displayedMessages = useMemo(() => {
    const q = inChatSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => (m.content || '').toLowerCase().includes(q));
  }, [messages, inChatSearch]);

  if (!conversation) {
    return (
      <div className="hidden md:flex flex-1 items-center justify-center bg-slate-100/50 dark:bg-[#080C15]">
        <EmptyState
          icon={MessageCircle}
          title="Welcome to CHATWAVE"
          description="Select a conversation from the middle panel or start a new encrypted chat or group wave."
          action={
            <button
              type="button"
              onClick={onOpenNewChat}
              className="px-5 py-2.5 rounded-2xl gradient-bg text-white text-sm font-semibold shadow-glow hover:opacity-95 transition"
            >
              Start Messaging
            </button>
          }
        />
      </div>
    );
  }

  const headerTitle = conversation.isGroupChat
    ? conversation.groupName
    : partner?.name || 'User';
  const headerAvatar = conversation.isGroupChat
    ? conversation.groupPicture
    : partner?.profilePicture;
  const partnerOnline = partner
    ? isUserOnline(partner._id) || Boolean(partner.isOnline)
    : false;
  const groupOnlineCount = conversation.isGroupChat
    ? (conversation.participants || []).filter(
        (p) => isUserOnline(p._id) || p.isOnline
      ).length
    : 0;
  const typingList = typingMap[conversationId] || [];

  const renderTicks = (msg) => {
    if (msg.sender?._id !== user?._id) return null;
    const otherReaders = (msg.readBy || []).filter(
      (id) => (id._id || id) !== user?._id
    );
    const otherDelivered = (msg.deliveredTo || []).filter(
      (id) => (id._id || id) !== user?._id
    );
    if (otherReaders.length > 0) {
      return <CheckCheck className="w-3.5 h-3.5 text-sky-300" title="Read" />;
    }
    if (otherDelivered.length > 0 || partnerOnline) {
      return <CheckCheck className="w-3.5 h-3.5 text-white/75" title="Delivered" />;
    }
    return <Check className="w-3.5 h-3.5 text-white/70" title="Sent" />;
  };

  return (
    <section className="flex-1 flex flex-col h-full min-w-0 bg-slate-100/40 dark:bg-[#080C15] relative">
      {/* Chat Header */}
      <header className="px-4 sm:px-6 py-3.5 bg-white/90 dark:bg-[#0F1524]/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="md:hidden p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Back to conversations"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleInfo}
            className="flex items-center gap-3 min-w-0 text-left group"
          >
            <Avatar
              src={headerAvatar}
              name={headerTitle}
              size="md"
              isOnline={conversation.isGroupChat ? groupOnlineCount > 0 : partnerOnline}
              isGroup={conversation.isGroupChat}
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate group-hover:text-brand-500 transition">
                {headerTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {typingList.length > 0 ? (
                  <span className="text-brand-500 font-semibold">
                    {typingList.map((t) => t.name?.split(' ')[0]).join(', ')} typing...
                  </span>
                ) : conversation.isGroupChat ? (
                  `${conversation.participants?.length || 0} members · ${groupOnlineCount} online`
                ) : partnerOnline ? (
                  <span className="text-emerald-500 font-semibold">Online</span>
                ) : (
                  formatLastSeen(partner?.lastSeen)
                )}
              </p>
            </div>
          </button>
        </div>

        {/* Header Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSearchBar((v) => !v)}
            title="Search within conversation"
            className={`p-2.5 rounded-xl transition ${
              showSearchBar
                ? 'bg-brand-500/15 text-brand-500'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {!conversation.isGroupChat && partner && (
            <>
              <button
                type="button"
                onClick={() =>
                  initiateCall({
                    targetUser: partner,
                    conversationId,
                    callType: 'voice',
                  })
                }
                title="Voice Call"
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
              >
                <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  initiateCall({
                    targetUser: partner,
                    conversationId,
                    callType: 'video',
                  })
                }
                title="Video Call"
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
              >
                <Video className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleInfo}
            title="Conversation Details"
            className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
          >
            <Info className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* Search Within Conversation Bar */}
      {showSearchBar && (
        <div className="px-4 sm:px-6 py-2.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 animate-slide-up">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={inChatSearch}
            onChange={(e) => setInChatSearch(e.target.value)}
            placeholder="Search messages in this conversation..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
          />
          {inChatSearch && (
            <span className="text-xs text-slate-400">
              {displayedMessages.length} match{displayedMessages.length === 1 ? '' : 'es'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setShowSearchBar(false);
              setInChatSearch('');
            }}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Message History Area */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3"
      >
        {loadingMore && (
          <div className="text-center py-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-900 text-xs text-slate-500 shadow-sm">
              <span className="w-3 h-3 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
              Loading older messages...
            </span>
          </div>
        )}

        {loading ? (
          <MessageListSkeleton />
        ) : displayedMessages.length === 0 ? (
          <EmptyState
            title={inChatSearch ? 'No matching messages' : 'Say hello!'}
            description={
              inChatSearch
                ? 'No messages matched your search query.'
                : 'Send a message, emoji, or file attachment to kick off the conversation.'
            }
          />
        ) : (
          displayedMessages.map((msg, idx) => {
            const isOwn = msg.sender?._id === user?._id;
            const prevMsg = displayedMessages[idx - 1];
            const showDate =
              !prevMsg ||
              new Date(prevMsg.createdAt).toDateString() !==
                new Date(msg.createdAt).toDateString();

            const groupedReactions = (msg.reactions || []).reduce((acc, r) => {
              acc[r.emoji] = (acc[r.emoji] || 0) + 1;
              return acc;
            }, {});

            return (
              <div key={msg._id} className="space-y-2">
                {showDate && (
                  <div className="flex justify-center my-3">
                    <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shadow-sm">
                      {formatDateDivider(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div
                  className={`group flex items-end gap-2 ${
                    isOwn ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isOwn && (
                    <Avatar
                      src={msg.sender?.profilePicture}
                      name={msg.sender?.name}
                      size="xs"
                      className="mb-1"
                    />
                  )}

                  {/* Hover Action Bar (Own messages on left) */}
                  {!msg.isDeleted && isOwn && (
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 self-center">
                      <button
                        type="button"
                        onClick={() =>
                          setReactMenuId((prev) => (prev === msg._id ? null : msg._id))
                        }
                        title="React"
                        className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <SmilePlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Reply"
                        className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                      {msg.content && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsg(msg);
                            setText(msg.content);
                            setReplyTo(null);
                          }}
                          title="Edit"
                          className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg, 'everyone')}
                        title="Delete for everyone"
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div className="relative max-w-[78%] sm:max-w-[65%]">
                    {reactMenuId === msg._id && (
                      <div
                        className={`absolute -top-11 ${
                          isOwn ? 'right-0' : 'left-0'
                        } z-20 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl animate-slide-up`}
                      >
                        {QUICK_REACTIONS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => handleReact(msg._id, em)}
                            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-base transition-transform hover:scale-125"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-4 py-2.5 shadow-sm ${
                        msg.isDeleted
                          ? 'bg-slate-200/70 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 italic text-xs'
                          : isOwn
                          ? 'gradient-bg text-white rounded-br-md'
                          : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-md'
                      }`}
                    >
                      {/* Group Sender Name */}
                      {!isOwn && conversation.isGroupChat && !msg.isDeleted && (
                        <p className="text-[11px] font-bold text-brand-500 dark:text-brand-400 mb-1">
                          {msg.sender?.name}
                        </p>
                      )}

                      {/* Reply Quote */}
                      {msg.replyTo && !msg.isDeleted && (
                        <div
                          className={`mb-2 pl-2.5 py-1 border-l-2 rounded-r-lg text-xs ${
                            isOwn
                              ? 'border-white/60 bg-white/10 text-white/90'
                              : 'border-brand-500 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <p className="font-bold text-[11px]">
                            {msg.replyTo.sender?.name || 'Message'}
                          </p>
                          <p className="truncate max-w-xs">
                            {msg.replyTo.isDeleted
                              ? 'Deleted message'
                              : msg.replyTo.content || '📎 Attachment'}
                          </p>
                        </div>
                      )}

                      {msg.isDeleted ? (
                        <p>This message was deleted</p>
                      ) : (
                        <>
                          {/* Attachments */}
                          {msg.attachments?.length > 0 && (
                            <div className="space-y-2 mb-1.5">
                              {msg.attachments.map((att, aIdx) => {
                                const isImg = att.mimeType?.startsWith('image/');
                                const url = resolveAssetUrl(att.url);
                                if (isImg) {
                                  return (
                                    <img
                                      key={aIdx}
                                      src={url}
                                      alt={att.name}
                                      onClick={() => setLightboxImage(att)}
                                      className="max-h-64 rounded-xl object-cover cursor-pointer hover:opacity-95 transition border border-black/10"
                                    />
                                  );
                                }
                                return (
                                  <a
                                    key={aIdx}
                                    href={url}
                                    download={att.name}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`flex items-center gap-3 p-2.5 rounded-xl transition ${
                                      isOwn
                                        ? 'bg-white/15 hover:bg-white/25 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
                                    }`}
                                  >
                                    <FileText className="w-5 h-5 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold truncate">
                                        {att.name}
                                      </p>
                                      <p className="text-[10px] opacity-75">
                                        {formatFileSize(att.size)}
                                      </p>
                                    </div>
                                    <Download className="w-4 h-4 shrink-0" />
                                  </a>
                                );
                              })}
                            </div>
                          )}

                          {msg.content && (
                            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                              {msg.content}
                            </p>
                          )}
                        </>
                      )}

                      {/* Timestamp & Status */}
                      <div
                        className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${
                          isOwn && !msg.isDeleted
                            ? 'text-white/75'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {msg.editedAt && !msg.isDeleted && <span>edited</span>}
                        <span>{formatMessageTime(msg.createdAt)}</span>
                        {!msg.isDeleted && renderTicks(msg)}
                      </div>
                    </div>

                    {/* Reactions Row */}
                    {Object.keys(groupedReactions).length > 0 && !msg.isDeleted && (
                      <div
                        className={`flex flex-wrap gap-1 mt-1 ${
                          isOwn ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {Object.entries(groupedReactions).map(([emoji, count]) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleReact(msg._id, emoji)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs shadow-sm hover:scale-105 transition"
                          >
                            <span>{emoji}</span>
                            {count > 1 && (
                              <span className="text-[10px] font-bold text-slate-500">
                                {count}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Hover Action Bar (Incoming messages on right) */}
                  {!msg.isDeleted && !isOwn && (
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 self-center">
                      <button
                        type="button"
                        onClick={() =>
                          setReactMenuId((prev) => (prev === msg._id ? null : msg._id))
                        }
                        title="React"
                        className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <SmilePlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Reply"
                        className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg, 'me')}
                        title="Delete for me"
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Typing Bubble */}
        {typingList.length > 0 && (
          <div className="flex items-center gap-2 pt-1">
            <div className="px-4 py-2.5 rounded-2xl rounded-bl-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-brand-500 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-accent-500 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer Area */}
      <footer className="p-3 sm:p-4 bg-white/90 dark:bg-[#0F1524]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/80 mb-14 md:mb-0 relative">
        {/* Emoji Picker */}
        {showEmoji && (
          <div className="absolute bottom-20 left-4 z-30">
            <EmojiPickerPopover
              onSelect={(emoji) => setText((prev) => `${prev}${emoji}`)}
            />
          </div>
        )}

        {/* Reply or Edit Banner */}
        {(replyTo || editingMsg) && (
          <div className="mb-2.5 px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border-l-4 border-brand-500 flex items-center justify-between gap-3 animate-slide-up">
            <div className="min-w-0">
              <p className="text-xs font-bold text-brand-600 dark:text-brand-400">
                {editingMsg
                  ? 'Editing message'
                  : `Replying to ${replyTo.sender?.name || 'User'}`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {editingMsg
                  ? editingMsg.content
                  : replyTo.content || '📎 Attachment'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReplyTo(null);
                setEditingMsg(null);
                if (editingMsg) setText('');
              }}
              className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Selected Attachments Preview */}
        {files.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-xs font-medium text-brand-700 dark:text-brand-300"
              >
                <span className="truncate max-w-[160px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="hover:text-rose-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {isPartnerBlocked ? (
          <div className="py-2.5 text-center text-xs font-medium text-rose-500">
            You blocked {partner?.name}. Open Contact Info to unblock and resume messaging.
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setShowEmoji((v) => !v)}
              title="Emoji"
              className={`p-3 rounded-2xl transition shrink-0 ${
                showEmoji
                  ? 'bg-brand-500/15 text-brand-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-500'
              }`}
            >
              <Smile className="w-5 h-5" />
            </button>

            {!editingMsg && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach image or document"
                  className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand-500 transition shrink-0"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.txt,.zip,.csv,.xlsx"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </>
            )}

            <textarea
              rows={1}
              value={text}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                editingMsg ? 'Update your message...' : 'Write a message...'
              }
              className="flex-1 max-h-32 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 resize-none"
            />

            <button
              type="submit"
              disabled={sending || (!text.trim() && files.length === 0)}
              className="p-3 rounded-2xl gradient-bg text-white shadow-glow hover:opacity-95 disabled:opacity-40 disabled:shadow-none transition shrink-0"
              aria-label="Send message"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        )}
      </footer>

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </section>
  );
}
