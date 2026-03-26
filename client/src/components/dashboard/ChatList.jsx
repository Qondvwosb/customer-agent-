import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { formatDate, truncate } from '../../utils/helpers';

export default function ChatList({ chats, activeChat, onSelect, emptyText }) {
  if (!chats || chats.length === 0) {
    return <div className="chat-list__empty">{emptyText || 'No chats found'}</div>;
  }

  return (
    <div className="chat-list">
      {chats.map((chat) => (
        <div
          key={chat._id}
          className={`chat-list__item ${activeChat?._id === chat._id ? 'chat-list__item--active' : ''}`}
          onClick={() => onSelect(chat)}
          id={`chat-item-${chat._id}`}
        >
          <Avatar name={chat.customer?.name} size={38} />

          <div className="chat-list__item-info">
            <div className="chat-list__item-name">
              {chat.customer?.name || 'Customer'}
            </div>
            <div className="chat-list__item-preview">
              {chat.handoffReason
                ? truncate(chat.handoffReason, 40)
                : 'No messages yet'}
            </div>
          </div>

          <div className="chat-list__item-meta">
            <span className="chat-list__item-time">
              {formatDate(chat.updatedAt || chat.createdAt)}
            </span>
            <Badge status={chat.status} />
          </div>
        </div>
      ))}
    </div>
  );
}
