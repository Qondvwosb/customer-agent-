import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { HiOutlineLogout } from 'react-icons/hi';
import { useAuth } from '../../hooks/useAuth';

export default function ChatHeader({ chat }) {
  const { logout } = useAuth();

  const getStatus = () => {
    if (!chat) return 'offline';
    if (chat.status === 'withAi') return 'ai';
    if (chat.status === 'waitingForAgent') return 'waiting';
    if (chat.status === 'withAgent') return 'online';
    return 'offline';
  };

  const getTitle = () => {
    if (!chat) return 'Support Chat';
    if (chat.status === 'withAi') return 'AI Assistant';
    if (chat.status === 'waitingForAgent') return 'Finding an agent...';
    if (chat.status === 'withAgent') return chat.assignedAgent?.name || 'Live Agent';
    return 'Chat Ended';
  };

  const getSubtitle = () => {
    if (!chat) return 'Start a new conversation';
    if (chat.status === 'withAi') return 'Powered by Claude AI';
    if (chat.status === 'waitingForAgent') return 'Please wait — connecting you';
    if (chat.status === 'withAgent') return 'Live support';
    return 'This chat has been resolved';
  };

  return (
    <div className="chat-header">
      <div className="chat-header__avatar">
        <Avatar
          name={chat?.status === 'withAgent' ? chat?.assignedAgent?.name : 'AI'}
          size={38}
          color={chat?.status === 'withAgent' ? undefined : 'var(--primary)'}
        />
        <div className={`chat-header__status chat-header__status--${getStatus()}`} />
      </div>
      <div className="chat-header__info">
        <div className="chat-header__title">{getTitle()}</div>
        <div className="chat-header__subtitle">{getSubtitle()}</div>
      </div>
      <div className="chat-header__actions">
        {chat && <Badge status={chat.status} />}
        <button className="btn btn-icon btn-secondary" onClick={logout} title="Logout" id="chat-logout">
          <HiOutlineLogout size={18} />
        </button>
      </div>
    </div>
  );
}
