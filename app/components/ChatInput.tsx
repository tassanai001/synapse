'use client';

import { useState } from 'react';
import { Paperclip, Send } from 'lucide-react';
import { getDb } from '@/lib/surreal';
import { Channel, User } from './types';

interface ChatInputProps {
  currentChannel: Channel;
  currentUser: User;
  onSendMessage: (content: string) => void;
  placeholder?: string;
}

export default function ChatInput({ currentChannel, currentUser, onSendMessage, placeholder = 'Type a message...' }: ChatInputProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    setError(null);
    try {
      const db = await getDb();

      // Create new message in SurrealDB
      await db.create('message', {
        content: input.trim(),
        user: currentUser.id, // This is a record link like "user:me"
        room: `room:${currentChannel.id}`, // Record link to the room
        created_at: new Date().toISOString(),
      });

      // Clear input after successful creation
      setInput('');

      // Note: onSendMessage callback removed - live query handles message updates automatically
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      setError('Failed to send message. Please try again.');
      // Auto-clear error after 3 seconds
      setTimeout(() => setError(null), 3000);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-slate-200 dark:border-slate-700 p-4">
      {/* Error Message */}
      {error && (
        <div className="mb-3 px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}
      <div className="flex items-end gap-3">
        {/* Attach Button */}
        <button
          type="button"
          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          aria-label="Attach file"
        >
          <Paperclip size={20} />
        </button>

        {/* Text Input */}
        <div className="flex-1 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={sending}
            className="w-full px-4 py-3 pr-12 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 dark:placeholder-slate-400 disabled:opacity-50"
          />
        </div>

        {/* Send Button */}
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </div>
    </form>
  );
}
