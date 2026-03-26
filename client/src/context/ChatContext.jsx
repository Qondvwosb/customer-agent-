import { createContext, useState, useCallback, useContext, useEffect, useRef } from 'react';
import { SocketContext } from './SocketContext';
import { AuthContext } from './AuthContext';
import { SOCKET_EVENTS } from '../utils/constants';
import api from '../api/axios';

export const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { user } = useContext(AuthContext);
  const { emit, on, isConnected } = useContext(SocketContext);

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [queue, setQueue] = useState([]);
  const [stats, setStats] = useState(null);
  const [typingUsers, setTypingUsers] = useState({});
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const activeChatRef = useRef(null);
  activeChatRef.current = activeChat;

  // ---- Fetch chats ----
  const fetchChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const { data } = await api.get('/chats');
      setChats(data.chats);
    } catch (err) {
      console.error('Failed to fetch chats:', err);
    } finally {
      setLoadingChats(false);
    }
  }, []);

  // ---- Fetch messages for active chat ----
  const fetchMessages = useCallback(async (chatId) => {
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/chats/${chatId}/messages`);
      setMessages(data.messages);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // ---- Create chat ----
  const createChat = useCallback(async () => {
    try {
      const { data } = await api.post('/chats');
      setChats((prev) => [data.chat, ...prev]);
      return data.chat;
    } catch (err) {
      console.error('Failed to create chat:', err);
      return null;
    }
  }, []);

  // ---- Select chat ----
  const selectChat = useCallback(
    (chat) => {
      // Leave previous chat room
      if (activeChatRef.current) {
        emit(SOCKET_EVENTS.CHAT_LEAVE, { chatId: activeChatRef.current._id });
      }
      setActiveChat(chat);
      setMessages([]);
      if (chat) {
        fetchMessages(chat._id);
        emit(SOCKET_EVENTS.CHAT_JOIN, { chatId: chat._id });
      }
    },
    [emit, fetchMessages]
  );

  // ---- Send message ----
  const sendMessage = useCallback(
    (content, clientMessageId) => {
      if (!activeChatRef.current) return;
      emit(SOCKET_EVENTS.CHAT_SEND_MESSAGE, {
        chatId: activeChatRef.current._id,
        content,
        clientMessageId,
      });

      // Optimistic update
      const optimisticMsg = {
        _id: clientMessageId,
        chat: activeChatRef.current._id,
        senderType: user?.role || 'customer',
        senderUser: { _id: user?._id, name: user?.name, role: user?.role },
        content,
        timestamp: new Date().toISOString(),
        _optimistic: true,
      };
      setMessages((prev) => [...prev, optimisticMsg]);
    },
    [emit, user]
  );

  // ---- Send typing ----
  const sendTyping = useCallback(
    (isTyping) => {
      if (!activeChatRef.current) return;
      emit(SOCKET_EVENTS.CHAT_TYPING, {
        chatId: activeChatRef.current._id,
        isTyping,
      });
    },
    [emit]
  );

  // ---- Accept chat (agent) ----
  const acceptChat = useCallback(async (chatId) => {
    try {
      const { data } = await api.patch(`/chats/${chatId}/accept`);
      setChats((prev) =>
        prev.map((c) => (c._id === chatId ? data.chat : c))
      );
      setQueue((prev) => prev.filter((c) => c._id !== chatId));
      return data.chat;
    } catch (err) {
      console.error('Failed to accept chat:', err);
      return null;
    }
  }, []);

  // ---- Resolve chat (agent) ----
  const resolveChat = useCallback(async (chatId) => {
    try {
      const { data } = await api.patch(`/chats/${chatId}/resolve`);
      setChats((prev) =>
        prev.map((c) => (c._id === chatId ? data.chat : c))
      );
      if (activeChatRef.current?._id === chatId) {
        setActiveChat(data.chat);
      }
      return data.chat;
    } catch (err) {
      console.error('Failed to resolve chat:', err);
      return null;
    }
  }, []);

  // ---- Fetch queue (agent) ----
  const fetchQueue = useCallback(async () => {
    try {
      const { data } = await api.get('/chats/queue');
      setQueue(data.queue);
    } catch (err) {
      console.error('Failed to fetch queue:', err);
    }
  }, []);

  // ---- Fetch stats (agent) ----
  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get('/agents/stats');
      setStats(data.stats);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  // ====================================================
  //  SOCKET EVENT LISTENERS
  // ====================================================
  useEffect(() => {
    if (!isConnected) return;

    const cleanups = [];

    // New message received
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_NEW_MESSAGE, ({ message }) => {
        if (message.chat === activeChatRef.current?._id) {
          setMessages((prev) => {
            // Replace optimistic message or append
            const filtered = prev.filter(
              (m) => !(m._optimistic && m._id === message.clientMessageId)
            );
            // Prevent true duplicates
            if (filtered.some((m) => m._id === message._id)) return filtered;
            return [...filtered, message];
          });
        }
      })
    );

    // Message ack — replace optimistic message ID
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_MESSAGE_ACK, ({ messageId, chatId, isDuplicate }) => {
        if (!isDuplicate && chatId === activeChatRef.current?._id) {
          setMessages((prev) =>
            prev.map((m) =>
              m._optimistic ? { ...m, _id: messageId, _optimistic: false } : m
            )
          );
        }
      })
    );

    // Typing updates
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_TYPING_UPDATE, ({ chatId, userId, name, isTyping }) => {
        if (chatId === activeChatRef.current?._id) {
          setTypingUsers((prev) => {
            if (isTyping) return { ...prev, [userId]: name };
            const next = { ...prev };
            delete next[userId];
            return next;
          });
        }
      })
    );

    // Handoff started
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_HANDOFF_STARTED, ({ chatId }) => {
        setChats((prev) =>
          prev.map((c) =>
            c._id === chatId ? { ...c, status: 'waitingForAgent' } : c
          )
        );
        if (activeChatRef.current?._id === chatId) {
          setActiveChat((prev) => prev ? { ...prev, status: 'waitingForAgent' } : prev);
        }
      })
    );

    // Agent joined chat
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_AGENT_JOINED, ({ chatId, agentName }) => {
        setChats((prev) =>
          prev.map((c) =>
            c._id === chatId ? { ...c, status: 'withAgent' } : c
          )
        );
        if (activeChatRef.current?._id === chatId) {
          setActiveChat((prev) => prev ? { ...prev, status: 'withAgent' } : prev);
        }
      })
    );

    // Chat resolved
    cleanups.push(
      on(SOCKET_EVENTS.CHAT_RESOLVED, ({ chatId }) => {
        setChats((prev) =>
          prev.map((c) =>
            c._id === chatId ? { ...c, status: 'resolved' } : c
          )
        );
        if (activeChatRef.current?._id === chatId) {
          setActiveChat((prev) => prev ? { ...prev, status: 'resolved' } : prev);
        }
      })
    );

    // Agent: new chat waiting
    cleanups.push(
      on(SOCKET_EVENTS.AGENT_NEW_CHAT_WAITING, ({ chat }) => {
        setQueue((prev) => {
          if (prev.some((c) => c._id === chat._id)) return prev;
          return [...prev, chat];
        });
      })
    );

    // Agent: chat accepted
    cleanups.push(
      on(SOCKET_EVENTS.AGENT_CHAT_ACCEPTED, ({ chatId }) => {
        setQueue((prev) => prev.filter((c) => c._id !== chatId));
      })
    );

    // Agent: queue update
    cleanups.push(
      on(SOCKET_EVENTS.AGENT_QUEUE_UPDATE, ({ queue: q }) => {
        setQueue(q);
      })
    );

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [isConnected, on]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        messages,
        queue,
        stats,
        typingUsers,
        loadingChats,
        loadingMessages,
        fetchChats,
        fetchMessages,
        createChat,
        selectChat,
        sendMessage,
        sendTyping,
        acceptChat,
        resolveChat,
        fetchQueue,
        fetchStats,
        setActiveChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
