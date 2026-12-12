import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getStoredToken } from '../services/api';
import { useSound } from '../hooks/useSound';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingMap, setTypingMap] = useState({});
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('chatwave_sound');
    return saved === null ? true : saved === 'true';
  });

  const { playMessageSound, playRingSound } = useSound();
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    localStorage.setItem('chatwave_sound', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setConnected(false);
      setOnlineUsers(new Set());
      return;
    }

    const token = getStoredToken();
    const serverUrl = import.meta.env.VITE_SERVER_URL || undefined;
    const newSocket = io(serverUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    newSocket.on('users:online', (userIds) => {
      setOnlineUsers(new Set(userIds));
    });

    newSocket.on('user:status', ({ userId, isOnline }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    newSocket.on('typing:start', ({ conversationId, userId, name }) => {
      if (userId === user._id) return;
      setTypingMap((prev) => {
        const list = prev[conversationId] || [];
        if (list.some((item) => item.userId === userId)) return prev;
        return { ...prev, [conversationId]: [...list, { userId, name }] };
      });
    });

    newSocket.on('typing:stop', ({ conversationId, userId }) => {
      setTypingMap((prev) => {
        const list = prev[conversationId] || [];
        return {
          ...prev,
          [conversationId]: list.filter((item) => item.userId !== userId),
        };
      });
    });

    newSocket.on('message:new', ({ message }) => {
      if (message?.sender?._id !== user._id && soundEnabledRef.current) {
        playMessageSound();
      }
    });

    newSocket.on('call:incoming', (payload) => {
      setIncomingCall(payload);
      if (soundEnabledRef.current) {
        playRingSound();
      }
    });

    newSocket.on('call:accepted', (payload) => {
      setActiveCall((prev) =>
        prev ? { ...prev, status: 'connected', startedAt: Date.now(), ...payload } : prev
      );
    });

    newSocket.on('call:rejected', () => {
      setActiveCall(null);
      setIncomingCall(null);
    });

    newSocket.on('call:ended', () => {
      setActiveCall(null);
      setIncomingCall(null);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [isAuthenticated, user?._id]);

  const initiateCall = ({ targetUser, conversationId, callType = 'voice' }) => {
    if (!socket || !targetUser) return;
    const callData = {
      conversationId,
      targetUser,
      callType,
      status: 'ringing',
      isOutgoing: true,
    };
    setActiveCall(callData);
    socket.emit('call:initiate', {
      toUserId: targetUser._id,
      conversationId,
      callType,
    });
  };

  const acceptIncomingCall = () => {
    if (!socket || !incomingCall) return;
    socket.emit('call:accept', {
      toUserId: incomingCall.fromUser._id,
      conversationId: incomingCall.conversationId,
    });
    setActiveCall({
      conversationId: incomingCall.conversationId,
      targetUser: incomingCall.fromUser,
      callType: incomingCall.callType,
      status: 'connected',
      startedAt: Date.now(),
      isOutgoing: false,
    });
    setIncomingCall(null);
  };

  const rejectIncomingCall = () => {
    if (!socket || !incomingCall) return;
    socket.emit('call:reject', {
      toUserId: incomingCall.fromUser._id,
      conversationId: incomingCall.conversationId,
    });
    setIncomingCall(null);
  };

  const endActiveCall = () => {
    if (socket && activeCall?.targetUser?._id) {
      socket.emit('call:end', {
        toUserId: activeCall.targetUser._id,
        conversationId: activeCall.conversationId,
      });
    }
    setActiveCall(null);
  };

  const isUserOnline = (userId) => onlineUsers.has(userId);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        onlineUsers,
        isUserOnline,
        typingMap,
        soundEnabled,
        setSoundEnabled,
        incomingCall,
        activeCall,
        initiateCall,
        acceptIncomingCall,
        rejectIncomingCall,
        endActiveCall,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
