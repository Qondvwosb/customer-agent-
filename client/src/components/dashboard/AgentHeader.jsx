import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { useChat } from '../../hooks/useChat';
import { HiOutlineCheck, HiOutlineLogout } from 'react-icons/hi';

export default function AgentHeader() {
  const { activeChat, resolveChat } = useChat();

  if (!activeChat) return null;

  const handleResolve = () => {
    if (window.confirm('Are you sure you want to resolve this chat?')) {
      resolveChat(activeChat._id);
    }
  };

  return (
    <div className="agent-header">
      <div className="agent-header__left">
        <Avatar name={activeChat.customer?.name} size={36} />
        <div>
          <div className="agent-header__customer-name">
            {activeChat.customer?.name || 'Customer'}
          </div>
          <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-secondary)' }}>
            {activeChat.customer?.email}
          </div>
        </div>
        <Badge status={activeChat.status} />
      </div>

      <div className="agent-header__right">
        {activeChat.status === 'withAgent' && (
          <button
            className="btn btn-sm btn-success"
            onClick={handleResolve}
            id="resolve-chat-btn"
          >
            <HiOutlineCheck size={16} />
            Resolve
          </button>
        )}
      </div>
    </div>
  );
}
