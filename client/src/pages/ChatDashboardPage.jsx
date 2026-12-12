import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import ConversationList from '../components/ConversationList';
import ChatWindow from '../components/ChatWindow';
import NewChatModal from '../components/NewChatModal';
import CreateGroupModal from '../components/CreateGroupModal';
import GroupInfoDrawer from '../components/GroupInfoDrawer';
import UserInfoDrawer from '../components/UserInfoDrawer';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { conversationService } from '../services/conversationService';

export default function ChatDashboardPage({
  defaultFilter = 'all',
  routeConversationId = null,
}) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(routeConversationId || null);
  const [filter, setFilter] = useState(searchParams.get('filter') || defaultFilter);

  const [showNewChat, setShowNewChat] = useState(searchParams.get('newChat') === '1');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);

  useEffect(() => {
    if (routeConversationId) {
      setSelectedId(routeConversationId);
    }
  }, [routeConversationId]);

  useEffect(() => {
    const paramFilter = searchParams.get('filter');
    if (paramFilter) setFilter(paramFilter);
    if (searchParams.get('newChat') === '1') {
      setShowNewChat(true);
      searchParams.delete('newChat');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  const loadConversations = useCallback(async () => {
    try {
      const res = await conversationService.getConversations();
      setConversations(res.conversations || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Real-time conversation & message updates for sidebar preview & unread count
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ message }) => {
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c._id === message.conversationId);
        if (idx === -1) {
          loadConversations();
          return prev;
        }
        const target = prev[idx];
        const isCurrentlyOpen = selectedId === message.conversationId;
        const isIncoming = message.sender?._id !== user?._id;
        const updated = {
          ...target,
          lastMessage: message,
          updatedAt: message.createdAt,
          unreadCount:
            isIncoming && !isCurrentlyOpen
              ? (target.unreadCount || 0) + 1
              : isCurrentlyOpen
              ? 0
              : target.unreadCount || 0,
        };
        const rest = prev.filter((c) => c._id !== message.conversationId);
        return [updated, ...rest];
      });
    };

    const handleConversationUpdated = ({ conversation }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conversation._id);
        if (!exists) return [conversation, ...prev];
        return prev.map((c) =>
          c._id === conversation._id
            ? { ...conversation, unreadCount: c.unreadCount }
            : c
        );
      });
    };

    const handleConversationRemoved = ({ conversationId }) => {
      setConversations((prev) => prev.filter((c) => c._id !== conversationId));
      if (selectedId === conversationId) {
        setSelectedId(null);
        setShowInfoDrawer(false);
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('conversation:updated', handleConversationUpdated);
    socket.on('conversation:removed', handleConversationRemoved);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('conversation:updated', handleConversationUpdated);
      socket.off('conversation:removed', handleConversationRemoved);
    };
  }, [socket, selectedId, user?._id, loadConversations]);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c._id === selectedId) || null,
    [conversations, selectedId]
  );

  const selectedPartner = useMemo(() => {
    if (!selectedConversation || selectedConversation.isGroupChat) return null;
    return (
      (selectedConversation.participants || []).find((p) => p._id !== user?._id) || null
    );
  }, [selectedConversation, user?._id]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const handleSelectConversation = (conv) => {
    setSelectedId(conv._id);
    setShowInfoDrawer(false);
    setConversations((prev) =>
      prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c))
    );
    if (conv.isGroupChat) {
      navigate(`/chat/group/${conv._id}`, { replace: true });
    } else {
      navigate(`/chat/direct/${conv._id}`, { replace: true });
    }
  };

  const handleStartDirectChat = async (targetUser) => {
    try {
      const res = await conversationService.createOrGetDirect(targetUser._id);
      const conv = res.conversation;
      setConversations((prev) => {
        if (prev.some((c) => c._id === conv._id)) return prev;
        return [conv, ...prev];
      });
      handleSelectConversation(conv);
    } catch (err) {
      toast.error(err.message || 'Could not start conversation');
    }
  };

  const handleCreateGroup = async (formData) => {
    const res = await conversationService.createGroup(formData);
    const conv = res.conversation;
    setConversations((prev) => [conv, ...prev]);
    toast.success(`Group "${conv.groupName}" created!`);
    handleSelectConversation(conv);
  };

  const handleTogglePin = async (id) => {
    try {
      const res = await conversationService.togglePin(id);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === id ? { ...c, pinnedBy: res.conversation.pinnedBy } : c
        )
      );
      toast.info(res.pinned ? 'Conversation pinned' : 'Conversation unpinned');
    } catch (err) {
      toast.error(err.message || 'Could not update pin');
    }
  };

  const handleToggleArchive = async (id) => {
    try {
      const res = await conversationService.toggleArchive(id);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === id ? { ...c, archivedBy: res.conversation.archivedBy } : c
        )
      );
      toast.info(res.archived ? 'Conversation archived' : 'Moved back to chats');
    } catch (err) {
      toast.error(err.message || 'Could not update archive');
    }
  };

  const handleDeleteConversation = async (id) => {
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await conversationService.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setShowInfoDrawer(false);
        navigate('/chat', { replace: true });
      }
      toast.success('Conversation deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete conversation');
    }
  };

  const handleMessageSent = (message) => {
    setConversations((prev) => {
      const target = prev.find((c) => c._id === message.conversationId);
      if (!target) return prev;
      const updated = {
        ...target,
        lastMessage: message,
        updatedAt: message.createdAt,
        unreadCount: 0,
      };
      return [updated, ...prev.filter((c) => c._id !== message.conversationId)];
    });
  };

  const handleSelectNav = (navId) => {
    if (navId === 'groups') {
      setFilter('groups');
      navigate('/groups');
    } else {
      setFilter(navId);
      navigate(`/chat?filter=${navId}`);
    }
  };

  return (
    <DashboardLayout
      activeNav={filter}
      onSelectNav={handleSelectNav}
      onOpenSearch={() => setShowNewChat(true)}
      unreadTotal={unreadTotal}
    >
      {/* Responsive Middle Panel: hidden on mobile when a chat is selected */}
      <div className={`${selectedId ? 'hidden md:flex' : 'flex'} w-full md:w-auto h-full`}>
        <ConversationList
          conversations={conversations}
          loading={loading}
          selectedId={selectedId}
          filter={filter}
          onSelectFilter={setFilter}
          onSelectConversation={handleSelectConversation}
          onOpenNewChat={() => setShowNewChat(true)}
          onOpenNewGroup={() => setShowNewGroup(true)}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onDeleteConversation={handleDeleteConversation}
        />
      </div>

      {/* Responsive Right Chat Panel */}
      <div className={`${selectedId ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 h-full`}>
        <ChatWindow
          conversation={selectedConversation}
          onBack={() => {
            setSelectedId(null);
            setShowInfoDrawer(false);
            navigate(filter === 'groups' ? '/groups' : '/chat', { replace: true });
          }}
          onToggleInfo={() => setShowInfoDrawer((v) => !v)}
          onMessageSent={handleMessageSent}
          onOpenNewChat={() => setShowNewChat(true)}
        />
      </div>

      {/* Right Info Drawer */}
      {selectedConversation &&
        (selectedConversation.isGroupChat ? (
          <GroupInfoDrawer
            conversation={selectedConversation}
            isOpen={showInfoDrawer}
            onClose={() => setShowInfoDrawer(false)}
            onConversationUpdated={(updated) =>
              setConversations((prev) =>
                prev.map((c) =>
                  c._id === updated._id ? { ...updated, unreadCount: c.unreadCount } : c
                )
              )
            }
            onConversationRemoved={(removedId) => {
              setConversations((prev) => prev.filter((c) => c._id !== removedId));
              setSelectedId(null);
              navigate('/chat', { replace: true });
            }}
          />
        ) : (
          <UserInfoDrawer
            partner={selectedPartner}
            conversation={selectedConversation}
            isOpen={showInfoDrawer}
            onClose={() => setShowInfoDrawer(false)}
            onConversationRemoved={(removedId) => {
              setConversations((prev) => prev.filter((c) => c._id !== removedId));
              setSelectedId(null);
              navigate('/chat', { replace: true });
            }}
          />
        ))}

      {/* Modals */}
      <NewChatModal
        isOpen={showNewChat}
        onClose={() => setShowNewChat(false)}
        onStartChat={handleStartDirectChat}
      />
      <CreateGroupModal
        isOpen={showNewGroup}
        onClose={() => setShowNewGroup(false)}
        onCreateGroup={handleCreateGroup}
      />
    </DashboardLayout>
  );
}
