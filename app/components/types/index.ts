export type UserStatus = 'online' | 'offline' | 'away' | 'busy';

// SurrealDB record type - id is in format "table:id" (e.g., "user:xyz")
export type SurrealId = string;

export interface User {
  id: SurrealId; // e.g., "user:me"
  name: string;
  title?: string;
  status: UserStatus;
  created_at?: string;
}

export interface Room {
  id: SurrealId; // e.g., "room:general"
  name: string;
  type: string;
  created_at?: string;
}

export interface Message {
  id: SurrealId; // e.g., "message:xyz"
  content: string;
  created_at: string; // SurrealDB uses created_at
  user: SurrealId | User; // Can be record link or populated record
  room: SurrealId | Room; // Can be record link or populated record
}

export interface Channel {
  id: string;
  name: string;
  type: 'channel';
  unreadCount?: number;
  members?: User[];
}
