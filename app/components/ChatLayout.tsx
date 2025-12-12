'use client';

import { useState, useEffect } from 'react';
import { getDb } from '@/lib/surreal';
import Sidebar from './Sidebar';
import ChatArea from './ChatArea';
import { Channel, User } from './types';

export default function ChatLayout() {
  const [activeChannelId, setActiveChannelId] = useState('general');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Current user - get or generate unique ID
  // In a real app, this would come from authentication
  const getCurrentUserId = () => {
    // Check if we're in the browser (not SSR)
    if (typeof window === 'undefined') {
      // During SSR, return a default ID
      return 'user:server';
    }

    const storedId = localStorage.getItem('currentUserId');
    if (storedId) return storedId;

    const newId = `user:${Date.now()}${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem('currentUserId', newId);
    return newId;
  };

  const currentUser: User = {
    id: getCurrentUserId(),
    name: process.env.NEXT_PUBLIC_CURRENT_USER_NAME || 'Alex Morgan',
    status: 'online',
  };

  // Hardcoded channels for MVP
  const channels: Channel[] = [
    { id: 'general', name: 'general', type: 'channel', unreadCount: 0 },
    { id: 'design', name: 'design', type: 'channel' },
    { id: 'development', name: 'development', type: 'channel', unreadCount: 0 },
    { id: 'random', name: 'random', type: 'channel' },
  ];

  // Hardcoded direct messages for MVP
  const directMessages: User[] = [
    { id: 'user:sarah', name: 'Sarah Chen', status: 'online' },
    { id: 'user:mike', name: 'Mike Torres', status: 'offline' },
    { id: 'user:emma', name: 'Emma Wilson', status: 'online' },
  ];

  const currentChannel = channels.find((c) => c.id === activeChannelId) || channels[0];

  // Initialize database connection
  useEffect(() => {
    const initDb = async () => {
      try {
        setLoading(true);
        const db = await getDb();
        console.log('✅ Database initialized in ChatLayout');
      } catch (err) {
        console.error('❌ Failed to initialize database:', err);
        setError(err instanceof Error ? err.message : 'Failed to connect to database');
      } finally {
        setLoading(false);
      }
    };

    initDb();
  }, []);

  const handleSendMessage = (content: string) => {
    // This is now handled in ChatInput component
    // The actual database write happens in ChatInput via the callback
  };

  const handleChannelSelect = (channelId: string) => {
    setActiveChannelId(channelId);
    // Messages will be loaded via live query in ChatArea
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-slate-50 dark:bg-slate-950 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-slate-600 dark:text-slate-400">Connecting to SurrealDB...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen bg-slate-50 dark:bg-slate-950 items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">Error: {error}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Make sure SurrealDB is running on port 8000
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar
        channels={channels}
        directMessages={directMessages}
        currentUser={currentUser}
        activeChannelId={activeChannelId}
        onChannelSelect={handleChannelSelect}
      />
      <ChatArea
        currentChannel={currentChannel}
        currentUser={currentUser}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}
