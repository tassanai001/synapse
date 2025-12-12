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

// ===============================================
// Type Guards for Runtime Type Checking
// ===============================================

/**
 * Type guard to check if an object is a User
 */
export function isUser(obj: any): obj is User {
  return obj && typeof obj === 'object' && typeof obj.id === 'string' && typeof obj.name === 'string';
}

/**
 * Type guard to check if an object is a Room
 */
export function isRoom(obj: any): obj is Room {
  return obj && typeof obj === 'object' && typeof obj.id === 'string' && typeof obj.name === 'string';
}

/**
 * Type guard to check if an object is a Message
 */
export function isMessage(obj: any): obj is Message {
  return obj && typeof obj === 'object' && typeof obj.id === 'string' && typeof obj.content === 'string';
}

// ===============================================
// Helper Functions for Type-Safe Access
// ===============================================

/**
 * Extract room ID from either a SurrealId string or Room object
 */
export function getRoomId(room: SurrealId | Room): SurrealId {
  return typeof room === 'string' ? room : room.id;
}

/**
 * Extract user ID from either a SurrealId string or User object
 */
export function getUserId(user: SurrealId | User): SurrealId {
  return typeof user === 'string' ? user : user.id;
}

/**
 * Safely get user name from either a SurrealId string or User object
 */
export function getUserName(user: SurrealId | User): string {
  if (typeof user === 'string') {
    return 'Unknown User';
  }
  return user.name || 'Unknown User';
}

/**
 * Check if a message belongs to a specific room
 */
export function isMessageInRoom(message: Message, roomId: SurrealId): boolean {
  const messageRoomId = getRoomId(message.room);
  return messageRoomId === roomId;
}

/**
 * Check if a message is from a specific user
 */
export function isMessageFromUser(message: Message, userId: SurrealId): boolean {
  const messageUserId = getUserId(message.user);
  return messageUserId === userId;
}
