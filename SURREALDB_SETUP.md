# SurrealDB Integration Guide

This guide will help you set up SurrealDB and integrate it with your Next.js chat application.

## Prerequisites

- SurrealDB v2.x running in a Docker container
- Port 8000 exposed on your host machine
- Node.js 18+ and npm

---

## 📦 Step 1: Install Dependencies

The integration has already been completed! The following packages have been installed:

```bash
npm install surrealdb
```

---

## 🗄️ Step 2: Initialize SurrealDB Database

### 2.1 Start SurrealDB Container

If you haven't started SurrealDB yet:

```bash
docker run --rm -p 8000:8000 surrealdb/surrealdb:latest start --log debug --user root --pass root
```

Or if you have a startup script:

```bash
./start-surrealdb.sh
```

### 2.2 Run Database Initialization Script

Execute the `init.surql` script against your SurrealDB instance. You can use one of these methods:

#### Option A: Using curl (Recommended)

```bash
curl -X POST -u root:root -H "NS: test" -H "DB: test" -H "Accept: application/json" \
  --data-binary @init.surql \
  http://127.0.0.1:8000/sql
```

#### Option B: Using Surreal CLI (if installed)

```bash
surreal sql --conn ws://127.0.0.1:8000/rpc --user root --pass root --ns test --db test --file init.surql
```

### 2.3 Verify Database Setup

Connect to SurrealDB and verify tables were created:

```bash
curl -X POST -u root:root -H "NS: test" -H "DB: test" \
  --data "INFO FOR DB;" \
  http://127.0.0.1:8000/sql
```

You should see tables: `user`, `room`, and `message`.

---

## 🚀 Step 3: Run the Next.js Application

Start the development server:

```bash
npm run dev
```

The application will run on `http://localhost:3000`

---

## 🔧 Integration Details

### Database Schema

The following tables have been created:

1. **user** - Stores user information
   - `id` - Record ID (e.g., `user:me`)
   - `name` - User's display name
   - `title` - User's job title
   - `status` - Online status
   - `created_at` - Creation timestamp

2. **room** - Stores chat rooms/channels
   - `id` - Record ID (e.g., `room:general`)
   - `name` - Room name
   - `type` - Room type
   - `created_at` - Creation timestamp

3. **message** - Stores chat messages
   - `id` - Record ID (e.g., `message:xyz`)
   - `content` - Message text
   - `created_at` - Creation timestamp
   - `user` - Record link to user table
   - `room` - Record link to room table

### Key Files Modified

1. **`lib/surreal.ts`** - Singleton service for database connection
   - Connects to `ws://127.0.0.1:8000/rpc`
   - Uses namespace: `test`, database: `test`
   - Authentication: `root` / `root`

2. **`app/components/types/index.ts`** - Updated TypeScript interfaces
   - Added `SurrealId` type for record IDs
   - Updated `Message` interface to use `created_at`
   - Added `Room` interface
   - Made `user` and `room` fields flexible (record link or populated)

3. **`app/components/ChatLayout.tsx`** - Main layout component
   - Initializes SurrealDB connection on mount
   - Manages loading and error states
   - Removed mock data

4. **`app/components/ChatArea.tsx`** - Chat display component
   - Loads initial messages from database
   - Implements `db.live()` for real-time updates
   - Subscribes to CREATE, UPDATE, DELETE events

5. **`app/components/ChatInput.tsx`** - Message input component
   - Saves new messages to SurrealDB
   - Handles loading state during sends

6. **`app/components/MessageBubble.tsx`** - Message display component
   - Updated to handle both record links and populated user objects
   - Uses `created_at` field

---

## 🎯 How It Works

### Real-Time Updates Flow

1. **Initial Load**: ChatArea component fetches messages using `db.select('message').where('room', '=', 'room:general')`

2. **Live Query**: Establishes real-time connection with `db.live('message', callback)`

3. **New Message**: When user sends message:
   - ChatInput calls `db.create('message', {...})`
   - Live query receives CREATE event
   - Message list updates automatically

4. **Channel Switch**: UseEffect re-runs when `currentChannel.id` changes:
   - Kills previous live query
   - Loads new channel's messages
   - Creates new live query for that channel

---

## 🐛 Troubleshooting

### Connection Issues

**Problem**: "Failed to connect to SurrealDB"
- **Solution**: Ensure SurrealDB is running on port 8000
- Check: `docker ps | grep surrealdb`

**Problem**: "Database not found"
- **Solution**: Verify namespace/database exist: `INFO FOR DB;`
- Re-run initialization script if needed

### Type Errors

**Problem**: Type errors related to user field
- **Solution**: User can be either a string (record link) or User object
- Check `typeof message.user === 'string'` before accessing properties

### Live Query Issues

**Problem**: Messages not updating in real-time
- **Solution**: Check that live query is properly killed when channel changes
- Verify `liveQueryRef.current` is being cleaned up

---

## 🔒 Security Note

The current implementation uses **PERMISSIONS FOR ALL USING true** for public access. This is **ONLY for MVP/demo purposes**.

For production:
1. Implement proper authentication
2. Configure Row-Level Security (RLS)
3. Use scoped tokens
4. Add input validation and sanitization

---

## 📚 Additional Resources

- [SurrealDB Documentation](https://docs.surrealdb.com/)
- [SurrealDB JavaScript SDK](https://github.com/surrealdb/surrealdb.js)
- [Next.js App Router](https://nextjs.org/docs/app)

---

## ✅ Testing the Integration

1. Start SurrealDB: `docker run --rm -p 8000:8000 surrealdb/surrealdb:latest start --user root --pass root`
2. Run initialization script (see Step 2.2 above)
3. Start Next.js: `npm run dev`
4. Open browser: `http://localhost:3000`
5. Send a message - it should appear instantly
6. Open another browser window to test real-time updates

---

## 🎨 Current Limitations

- User authentication not implemented (hardcoded current user)
- Channel switching doesn't load different message histories
- No message pagination or infinite scroll
- File attachments not implemented
- No message editing/deletion UI

---

## 🚀 Next Steps

To enhance this MVP:

1. Add user authentication
2. Implement message pagination
3. Add file upload support
4. Create user management
5. Add typing indicators
6. Implement message reactions
7. Add search functionality
8. Create direct messaging (1-on-1 chats)
9. Add message thread/reply feature
10. Implement message editing and deletion

---

## 📝 Summary

The integration is complete! Your Next.js application now:
- ✅ Connects to SurrealDB
- ✅ Loads messages from database
- ✅ Saves new messages to database
- ✅ Receives real-time updates via live queries
- ✅ Handles multiple users (record links)
- ✅ Maintains TypeScript type safety
