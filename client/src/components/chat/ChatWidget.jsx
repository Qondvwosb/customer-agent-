import { useEffect, useRef } from 'react';
import { useChat } from '../../hooks/useChat';
import ChatHeader from './ChatHeader';
import ChatBubble from './ChatBubble';
import ChatInput from './ChatInput';
import TypingIndicator from './TypingIndicator';
import Loader from '../common/Loader';
import { HiOutlineChatAlt2 } from 'react-icons/hi';

export default function ChatWidget() {
  const {
    activeChat,
    messages,
    typingUsers,
    loadingMessages,
    createChat,
    sendMessage,
    sendTyping,
    selectChat,
    fetchChats,
    chats,
  } = useChat();

  const messagesEndRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load chats on mount
  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Auto-select first active chat or create one
  useEffect(() => {
    if (chats.length > 0 && !activeChat) {
      const activeChats = chats.filter((c) => c.status !== 'resolved');
      if (activeChats.length > 0) {
        selectChat(activeChats[0]);
      }
    }
  }, [chats, activeChat, selectChat]);

  const handleStartChat = async () => {
    const chat = await createChat();
    if (chat) selectChat(chat);
  };

  const isDisabled = !activeChat || activeChat.status === 'resolved';

  const typingNames = Object.values(typingUsers);

  return (
    <div className="chat-container glass-strong">
      <ChatHeader chat={activeChat} />

      <div className="chat-messages" id="chat-messages-container">
        {!activeChat ? (
          <div className="chat-messages__empty">
            <HiOutlineChatAlt2 className="chat-messages__empty-icon" />
            <p>Welcome to Customer Support</p>
            <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>
              Our AI assistant is ready to help you
            </p>
            <button className="btn btn-primary" onClick={handleStartChat} id="start-chat-btn">
              Start a Conversation
            </button>
          </div>
        ) : loadingMessages ? (
          <div className="chat-messages__empty">
            <Loader size={32} />
            <p style={{ fontSize: 'var(--font-sm)' }}>Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-messages__empty">
            <HiOutlineChatAlt2 className="chat-messages__empty-icon" />
            <p style={{ fontSize: 'var(--font-sm)' }}>
              Send a message to start chatting
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <ChatBubble key={msg._id} message={msg} />
            ))}
          </>
        )}

        {typingNames.length > 0 && <TypingIndicator names={typingNames} />}
        <div ref={messagesEndRef} />
      </div>

      {activeChat?.status === 'waitingForAgent' && (
        <div className="handoff-banner">
          <span className="handoff-banner__icon">⏳</span>
          <span>Connecting you with a human agent...</span>
        </div>
      )}

      {activeChat?.status === 'resolved' ? (
        <div className="chat-input-container" style={{ justifyContent: 'center', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)' }}>This conversation has been resolved.</p>
          <button className="btn btn-primary" onClick={handleStartChat}>
            Start a New Conversation
          </button>
        </div>
      ) : (
        <ChatInput
          onSend={sendMessage}
          onTyping={sendTyping}
          disabled={isDisabled}
        />
      )}
    </div>
  );
}
