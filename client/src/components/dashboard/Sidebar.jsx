import { useState, useEffect } from 'react';
import { useChat } from '../../hooks/useChat';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../hooks/useAuth';
import { SOCKET_EVENTS } from '../../utils/constants';
import ChatList from './ChatList';
import ChatMetrics from './ChatMetrics';
import { HiOutlineStatusOnline, HiOutlineStatusOffline } from 'react-icons/hi';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { emit } = useSocket();
  const {
    chats,
    activeChat,
    queue,
    stats,
    selectChat,
    fetchChats,
    fetchQueue,
    fetchStats,
    acceptChat,
  } = useChat();

  const [tab, setTab] = useState('active');
  const [isOnline, setIsOnline] = useState(true);

  // Load data on mount
  useEffect(() => {
    fetchChats();
    fetchQueue();
    fetchStats();
    emit(SOCKET_EVENTS.AGENT_GO_ONLINE);
  }, [fetchChats, fetchQueue, fetchStats, emit]);

  // Refresh stats periodically
  useEffect(() => {
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const toggleOnline = () => {
    if (isOnline) {
      emit(SOCKET_EVENTS.AGENT_GO_OFFLINE);
      setIsOnline(false);
    } else {
      emit(SOCKET_EVENTS.AGENT_GO_ONLINE);
      setIsOnline(true);
    }
  };

  const handleAcceptChat = async (chat) => {
    const accepted = await acceptChat(chat._id);
    if (accepted) selectChat(accepted);
  };

  const activeChats = chats.filter((c) => c.status === 'withAgent' && c.assignedAgent?._id === user?._id);
  const allChats = chats.filter((c) => c.status !== 'resolved');

  return (
    <div className="sidebar">
      <div className="sidebar__header">
        <div>
          <div className="sidebar__title gradient-text">Agent Panel</div>
          <div className="sidebar__status">
            <span className={`sidebar__status-dot sidebar__status-dot--${isOnline ? 'online' : 'offline'}`} />
            {user?.name}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn btn-sm ${isOnline ? 'btn-success' : 'btn-secondary'}`}
            onClick={toggleOnline}
            title={isOnline ? 'Go offline' : 'Go online'}
            id="toggle-online-btn"
          >
            {isOnline ? <HiOutlineStatusOnline size={16} /> : <HiOutlineStatusOffline size={16} />}
            {isOnline ? 'Online' : 'Offline'}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={logout} id="agent-logout-btn">
            Logout
          </button>
        </div>
      </div>

      <ChatMetrics stats={stats} />

      <div className="sidebar__tabs">
        <button
          className={`sidebar__tab ${tab === 'active' ? 'sidebar__tab--active' : ''}`}
          onClick={() => setTab('active')}
          id="tab-active"
        >
          My Chats
          {activeChats.length > 0 && (
            <span className="sidebar__tab-badge">{activeChats.length}</span>
          )}
        </button>
        <button
          className={`sidebar__tab ${tab === 'queue' ? 'sidebar__tab--active' : ''}`}
          onClick={() => setTab('queue')}
          id="tab-queue"
        >
          Queue
          {queue.length > 0 && (
            <span className="sidebar__tab-badge">{queue.length}</span>
          )}
        </button>
        <button
          className={`sidebar__tab ${tab === 'all' ? 'sidebar__tab--active' : ''}`}
          onClick={() => setTab('all')}
          id="tab-all"
        >
          All
        </button>
      </div>

      {tab === 'active' && (
        <ChatList
          chats={activeChats}
          activeChat={activeChat}
          onSelect={selectChat}
          emptyText="No active chats assigned to you"
        />
      )}

      {tab === 'queue' && (
        <ChatList
          chats={queue}
          activeChat={activeChat}
          onSelect={handleAcceptChat}
          emptyText="Queue is empty — all caught up! 🎉"
        />
      )}

      {tab === 'all' && (
        <ChatList
          chats={allChats}
          activeChat={activeChat}
          onSelect={selectChat}
          emptyText="No chats yet"
        />
      )}
    </div>
  );
}
