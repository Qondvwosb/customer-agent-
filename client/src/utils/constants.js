export const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const CHAT_STATUS = {
  WITH_AI: 'withAi',
  WAITING_FOR_AGENT: 'waitingForAgent',
  WITH_AGENT: 'withAgent',
  RESOLVED: 'resolved',
};

export const SENDER_TYPE = {
  CUSTOMER: 'customer',
  AI: 'ai',
  AGENT: 'agent',
  SYSTEM: 'system',
};

export const SOCKET_EVENTS = {
  // Chat events
  CHAT_JOIN: 'chat:join',
  CHAT_LEAVE: 'chat:leave',
  CHAT_SEND_MESSAGE: 'chat:sendMessage',
  CHAT_NEW_MESSAGE: 'chat:newMessage',
  CHAT_MESSAGE_ACK: 'chat:messageAck',
  CHAT_TYPING: 'chat:typing',
  CHAT_TYPING_UPDATE: 'chat:typingUpdate',
  CHAT_HANDOFF_STARTED: 'chat:handoffStarted',
  CHAT_AGENT_JOINED: 'chat:agentJoined',
  CHAT_RESOLVED: 'chat:chatResolved',
  // Agent events
  AGENT_GO_ONLINE: 'agent:goOnline',
  AGENT_GO_OFFLINE: 'agent:goOffline',
  AGENT_NEW_CHAT_WAITING: 'agent:newChatWaiting',
  AGENT_CHAT_ACCEPTED: 'agent:chatAccepted',
  AGENT_QUEUE_UPDATE: 'agent:queueUpdate',
  AGENT_STATS_UPDATE: 'agent:statsUpdate',
};

export const STATUS_LABELS = {
  withAi: 'AI Assistant',
  waitingForAgent: 'Waiting for Agent',
  withAgent: 'With Agent',
  resolved: 'Resolved',
};
