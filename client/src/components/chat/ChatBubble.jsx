import { formatTime } from '../../utils/helpers';
import { SENDER_TYPE } from '../../utils/constants';

export default function ChatBubble({ message }) {
  const { senderType, content, timestamp, senderUser } = message;

  const getSenderLabel = () => {
    switch (senderType) {
      case SENDER_TYPE.AI:
        return '🤖 AI Assistant';
      case SENDER_TYPE.AGENT:
        return `🎧 ${senderUser?.name || 'Agent'}`;
      case SENDER_TYPE.SYSTEM:
        return null;
      default:
        return null;
    }
  };

  if (senderType === SENDER_TYPE.SYSTEM) {
    return <div className="chat-bubble chat-bubble--system">{content}</div>;
  }

  const senderLabel = getSenderLabel();

  return (
    <div className={`chat-bubble chat-bubble--${senderType}`}>
      {senderLabel && <div className="chat-bubble__sender">{senderLabel}</div>}
      <div>{content}</div>
      <div className="chat-bubble__time">{formatTime(timestamp)}</div>
    </div>
  );
}
