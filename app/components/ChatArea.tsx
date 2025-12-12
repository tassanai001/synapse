'use client';

import { useEffect } from 'react';
import { Hash, Users, Search, Bell } from 'lucide-react';
import { useLiveQuery } from '../hooks/useLiveQuery';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import { Message, Channel, User } from './types';

interface ChatAreaProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  currentChannel: Channel;
  currentUser: User;
  onSendMessage: (content: string) => void;
}

export default function ChatArea({ messages, setMessages, currentChannel, currentUser, onSendMessage }: ChatAreaProps) {

  // Format date helper
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
  };

  // Use live query hook for real-time messages
  const { data: liveMessages, loading, error } = useLiveQuery<Message>({
    table: 'message',
    filter: (msg: Message) => {
      const messageRoomId = typeof msg.room === 'string' ? msg.room : msg.room?.id;
      return messageRoomId === `room:${currentChannel.id}`;
    },
    fetchFields: 'user,room',
    initialQuery: `SELECT * FROM message WHERE room = room:${currentChannel.id} FETCH user`
  });

  // Update messages when live data changes
  useEffect(() => {
    setMessages(liveMessages);
  }, [liveMessages, setMessages]);

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Hash size={20} className="text-slate-500 dark:text-slate-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                #{currentChannel.name}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Team communication and collaboration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Users size={18} />
              <span>24</span>
            </div>

            <button
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              aria-label="Search"
            >
              <Search size={18} />
            </button>

            <button
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Date Divider */}
        <div className="flex items-center justify-center mb-6">
          <div className="text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-4">
            {formatDate(new Date().toISOString())}
          </div>
        </div>

        {/* Messages */}
        <div className="space-y-1">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwnMessage={message.user === currentUser.id || (message.user as User)?.id === currentUser.id}
            />
          ))}
        </div>
      </div>

      {/* Input Area */}
      <ChatInput
        currentChannel={currentChannel}
        currentUser={currentUser}
        onSendMessage={onSendMessage}
      />
    </div>
  );
}
