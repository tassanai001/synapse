'use client';

import { Message, User } from './types';

interface MessageBubbleProps {
  message: Message;
  isOwnMessage: boolean;
}

export default function MessageBubble({ message, isOwnMessage }: MessageBubbleProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  // Handle user field - can be either a record link or populated User object
  const user = typeof message.user === 'string' ? null : (message.user as User);
  const userName = user?.name || 'Unknown User';

  return (
    <div className={`flex mb-6 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex gap-3 max-w-[75%] ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div
          className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm ${
            isOwnMessage ? 'bg-indigo-600' : 'bg-slate-500 dark:bg-slate-600'
          }`}
        >
          {getInitials(userName)}
        </div>

        {/* Message Content */}
        <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
          {/* Username and Timestamp */}
          <div className={`flex items-center gap-2 mb-1 ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {userName}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {formatTime(message.created_at)}
            </span>
          </div>

          {/* Message Bubble */}
          <div
            className={`rounded-2xl px-4 py-2.5 ${
              isOwnMessage
                ? 'bg-indigo-600 text-white rounded-br-sm shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm shadow-sm'
            }`}
          >
            <p className="text-sm leading-relaxed break-words">{message.content}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
