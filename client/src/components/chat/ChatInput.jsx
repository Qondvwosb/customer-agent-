import { useState, useRef, useCallback } from 'react';
import { HiPaperAirplane } from 'react-icons/hi';
import { generateMessageId } from '../../utils/helpers';

export default function ChatInput({ onSend, onTyping, disabled }) {
  const [text, setText] = useState('');
  const typingRef = useRef(false);
  const typingTimeoutRef = useRef(null);

  const handleTyping = useCallback(() => {
    if (!typingRef.current) {
      typingRef.current = true;
      onTyping?.(true);
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      typingRef.current = false;
      onTyping?.(false);
    }, 2000);
  }, [onTyping]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const clientMessageId = generateMessageId();
    onSend(trimmed, clientMessageId);
    setText('');

    // Stop typing indicator
    clearTimeout(typingTimeoutRef.current);
    typingRef.current = false;
    onTyping?.(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-input-container">
      <textarea
        className="chat-input"
        rows={1}
        placeholder={disabled ? 'Chat has ended' : 'Type your message...'}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          handleTyping();
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        id="chat-message-input"
      />
      <button
        className="chat-send-btn"
        onClick={handleSend}
        disabled={!text.trim() || disabled}
        title="Send message"
        id="chat-send-button"
      >
        <HiPaperAirplane style={{ transform: 'rotate(90deg)' }} />
      </button>
    </div>
  );
}
