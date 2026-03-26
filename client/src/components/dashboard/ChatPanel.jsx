import { useEffect, useRef } from 'react';
import { useChat } from '../../hooks/useChat';
import AgentHeader from './AgentHeader';
import ChatBubble from '../chat/ChatBubble';
import ChatInput from '../chat/ChatInput';
import TypingIndicator from '../chat/TypingIndicator';
import Loader from '../common/Loader';
import { HiOutlineInbox } from 'react-icons/hi';

export default function ChatPanel() {
  const {
    activeChat,
    messages,
    typingUsers,
    loadingMessages,
    sendMessage,
    sendTyping,
  } = useChat();

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!activeChat) {
    return (
      <div className="chat-panel">
        <div className="chat-panel__empty">
          <HiOutlineInbox className="chat-panel__empty-icon" />
          <div className="chat-panel__empty-text">No chat selected</div>
          <div className="chat-panel__empty-sub">
            Select a chat from the sidebar or accept one from the queue
          </div>
        </div>
      </div>
    );
  }

  const isDisabled = activeChat.status === 'resolved' || activeChat.status === 'withAi';
  const typingNames = Object.values(typingUsers);

  return (
    <div className="chat-panel">
      <AgentHeader />

      <div className="chat-messages" id="agent-messages-container">
        {loadingMessages ? (
          <div className="chat-messages__empty">
            <Loader size={32} />
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-messages__empty">
            <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)' }}>
              No messages in this conversation yet
            </p>
          </div>
        ) : (
          messages.map((msg) => <ChatBubble key={msg._id} message={msg} />)
        )}

        {typingNames.length > 0 && <TypingIndicator names={typingNames} />}
        <div ref={messagesEndRef} />
      </div>

      <ChatInput
        onSend={sendMessage}
        onTyping={sendTyping}
        disabled={isDisabled}
      />
    </div>
  );
}
