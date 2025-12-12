# SurrealChat: PRD Implementation Feedback

## Overview
This document provides a comprehensive analysis of the alignment between the [PRD specification](file:///Users/tassanaiyeeton/projects/lab/synapse/doc/prd.md) and the actual implementation of SurrealChat.

**Review Date:** 2025-12-12
**Reviewer:** AI Code Reviewer

---

## 1. Critical Misalignments

### 1.1 ❌ Framework Stack Mismatch

**PRD Specification:**
- Frontend Framework: React with **Vite**
- Explicitly states: "สร้างด้วย Vite" (Created with Vite)

**Actual Implementation:**
- Frontend Framework: React with **Next.js**
- Technology: Next.js 16.0.10 (App Router)

**Impact:** HIGH
**Issue:** This is a fundamental architectural difference. Next.js provides SSR (Server-Side Rendering), API routes, and different build tooling compared to Vite's pure client-side approach.

**Recommendation:**
- If Next.js is the intended stack, update the PRD documentation to reflect this
- If Vite is required, the entire project needs to be rebuilt using `create-vite`

---

### 1.2 ❌ Database Connection Method Differs

**PRD Specification (Line 48):**
```typescript
await db.connect('ws://localhost:8000/rpc', {
  namespace: 'test',
  database: 'test',
});
```

**Actual Implementation ([surreal.ts:20-29](file:///Users/tassanaiyeeton/projects/lab/synapse/lib/surreal.ts#L20-L29)):**
```typescript
await dbInstance.connect('ws://127.0.0.1:8000/rpc');
await dbInstance.signin({
  username: 'root',
  password: 'root',
});
await dbInstance.use({ namespace: 'test', database: 'test' });
```

**Impact:** MEDIUM
**Issues:**
1. PRD shows single-step connection with namespace/database options
2. Implementation uses three-step process: connect → signin → use
3. IP address difference (localhost vs 127.0.0.1) - though commented as intentional for Docker compatibility
4. **Authentication added** (not mentioned in PRD) - requires root credentials

**Recommendation:**
- Update PRD to reflect the authentication requirement
- Document the three-step connection process
- Explain why authentication is needed for SurrealDB 2.x

---

### 1.3 ⚠️ State Management Pattern Deviation

**PRD Specification (Lines 17-20):**
- Use **Context API** for sharing DB connection
- Use `useState` + `useEffect` for chat data

**Actual Implementation:**
- **No Context API used** - direct import of `getDb()` function in components
- State management via props drilling ([ChatLayout.tsx](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatLayout.tsx))
- Singleton pattern for DB instance instead of Context

**Impact:** LOW-MEDIUM
**Issue:** While functionally equivalent, it doesn't match the PRD's explicit mention of Context API

**Recommendation:**
- Consider wrapping DB access in a Context Provider as per PRD
- Or update PRD to document the singleton pattern approach

---

## 2. Logic Issues & Bugs

### 2.1 🐛 Live Query Room Filtering

**File:** [ChatArea.tsx:62-93](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L62-L93)

**Issue:** The live query subscribes to **ALL** messages in the `message` table, then filters client-side:

```typescript
const liveQueryUuid = await db.live('message', (...data) => {
  const [action, result] = data as [string, unknown];

  if (action === 'CREATE' && typeof result === 'object' && result !== null) {
    const message = result as Message;
    // Client-side room filtering
    const messageRoomId = typeof message.room === 'string' ? message.room : message.room?.id;
    if (messageRoomId === `room:${currentChannel.id}`) {
      // Process message
    }
  }
});
```

**Impact:** MEDIUM-HIGH
**Problems:**
1. **Performance**: Receives ALL database messages, even from other rooms
2. **Scalability**: Won't scale with multiple active channels
3. **Privacy**: Client receives data for rooms they're not viewing

**Expected Behavior (per PRD Line 82):**
The PRD shows basic `db.live('message', callback)` without filtering, but best practice would filter at the database level.

**Recommendation:**
```typescript
// Use SurrealQL LIVE SELECT with WHERE clause
const liveQueryUuid = await db.query(
  `LIVE SELECT * FROM message WHERE room = $room`,
  { room: `room:${currentChannel.id}` }
);
```

---

### 2.2 🐛 Duplicate Message Prevention - Inefficient

**File:** [ChatArea.tsx:172-183](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L172-L183)

**Issue:** Messages are deduplicated THREE times:
1. `processedMessageIds` ref check (line 71)
2. Manual Set creation in state updater (line 75)
3. Final render-time deduplication (line 173-175)

```typescript
// Render-time deduplication
const uniqueMessages = Array.from(
  new Map(messages.map((msg) => [msg.id, msg])).values()
);
```

**Impact:** LOW-MEDIUM
**Problems:**
- O(n) performance cost on every render
- Indicates upstream data integrity issues
- Band-aid solution rather than fixing root cause

**Root Cause:** Likely related to issue 2.1 - receiving duplicate events from live query

**Recommendation:**
1. Fix live query filtering (see 2.1)
2. Ensure messages array maintains uniqueness in state
3. Remove render-time deduplication once upstream is fixed

---

### 2.3 🐛 Message Key Using Index - Anti-pattern

**File:** [ChatArea.tsx:178](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L178)

```typescript
<MessageBubble
  key={`${message.id}-${index}`}  // ❌ Using index in key
  message={message}
  isOwnMessage={...}
/>
```

**Issue:** Using `index` in the key defeats the purpose of having a unique `message.id`

**Impact:** LOW
**Problems:**
- React may not properly reconcile updates if message order changes
- Causes unnecessary re-renders

**Recommendation:**
```typescript
key={message.id}  // ✅ Use message.id only
```
Since messages are already deduplicated, message.id should be unique.

---

### 2.4 ⚠️ Missing User Data in Messages

**File:** [ChatArea.tsx:50](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L50)

**Initial Query:**
```typescript
const query = `SELECT * FROM message WHERE room = room:${currentChannel.id} FETCH user`;
```

**Issue:** Uses `FETCH user` to populate user data, which is good. However:

1. **Live query messages don't have FETCH** - new messages from live query won't have user details populated
2. Type handling is inconsistent: `message.user === currentUser.id || (message.user as User)?.id === currentUser.id`

**Impact:** MEDIUM
**Symptom:** Initial messages show user names, but new messages might not display correctly

**Recommendation:**
```typescript
// Ensure live query also fetches user data
// OR normalize state to always store user references and resolve separately
// OR ensure SurrealDB FETCH works with LIVE queries
```

---

## 3. Missing Features from PRD

### 3.1 📋 Incomplete Channel Implementation

**PRD Expectation:** Multi-channel support (general, design, development, random)

**Implementation:**
- Hardcoded channels exist in [ChatLayout.tsx:23-28](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatLayout.tsx#L23-L28)
- **Only `room:general` exists in database** ([init.surql:80-83](file:///Users/tassanaiyeeton/projects/lab/synapse/init.surql#L80-L83))

**Impact:** MEDIUM
**Issue:** Switching to design/development/random channels will fail silently

**Recommendation:**
Add missing rooms to init.surql:
```sql
CREATE room:design CONTENT { name: 'design', type: 'channel' };
CREATE room:development CONTENT { name: 'development', type: 'channel' };
CREATE room:random CONTENT { name: 'random', type: 'channel' };
```

---

### 3.2 📋 Custom Hook Not Implemented

**Implementation:**
- No `useLiveQuery` hook exists
- Live query logic is directly in `ChatArea` component
- Not reusable across components

**Impact:** MEDIUM
**Issues:**
- Code duplication if other components need live queries
- Harder to test
- Violates DRY principle

**Recommendation:**
Create a custom hook:
```typescript
// hooks/useLiveQuery.ts
export function useLiveQuery<T>(
  table: string,
  filter: (item: T) => boolean
) {
  const [data, setData] = useState<T[]>([]);
  // ... implementation
  return data;
}

// Usage in component
const messages = useLiveQuery('message',
  (msg) => msg.room === `room:${currentChannel.id}`
);
```

---

## 4. Code Quality Issues

### 4.1 ⚠️ Error Handling Incomplete

**Missing Error UX:**
- [ChatInput.tsx:38-40](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatInput.tsx#L38-L40): Message send failures are only logged to console
- No user feedback for failed message sends
- Comment says "You could add error handling UI here"

**Recommendation:**
Add toast notifications or inline error messages when operations fail.

---

### 4.2 ⚠️ Hardcoded Values

Multiple hardcoded values that should be environment variables:
- Database credentials: `root/root` ([surreal.ts:23-26](file:///Users/tassanaiyeeton/projects/lab/synapse/lib/surreal.ts#L23-L26))
- WebSocket URL: `ws://127.0.0.1:8000/rpc` ([surreal.ts:20](file:///Users/tassanaiyeeton/projects/lab/synapse/lib/surreal.ts#L20))
- Current user: `user:me` ([ChatLayout.tsx:16-20](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatLayout.tsx#L16-L20))

**Recommendation:**
Use Next.js environment variables:
```typescript
await dbInstance.connect(process.env.NEXT_PUBLIC_SURREALDB_URL);
```

---

### 4.3 ⚠️ Type Safety Issues

**File:** [ChatArea.tsx:68-69](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L68-L69)

```typescript
const messageRoomId = typeof message.room === 'string'
  ? message.room
  : message.room?.id;
```

**Issue:** Type system doesn't guarantee room structure, requires runtime checks

**Recommendation:**
Define proper TypeScript interfaces and use type guards.

---

## 5. Good Implementations ✅

### 5.1 ✅ Live Query Cleanup
Properly implemented cleanup in useEffect ([ChatArea.tsx:112-117](file:///Users/tassanaiyeeton/projects/lab/synapse/app/components/ChatArea.tsx#L112-L117))

### 5.2 ✅ Database Schema
Well-structured SurrealDB schema with proper indexes ([init.surql:27-30](file:///Users/tassanaiyeeton/projects/lab/synapse/init.surql#L27-L30))

### 5.3 ✅ Singleton Pattern
Database connection singleton prevents multiple connections ([surreal.ts:3-12](file:///Users/tassanaiyeeton/projects/lab/synapse/lib/surreal.ts#L3-L12))

### 5.4 ✅ Design Tokens
Comprehensive design system in [design-tokens.json](file:///Users/tassanaiyeeton/projects/lab/synapse/doc/design-tokens.json)

---

## 6. Testing Recommendations

### 6.1 Manual Testing Steps

1. **Start SurrealDB:**
   ```bash
   ./start-surrealdb.sh
   ```

2. **Initialize Database:**
   ```bash
   surreal import --conn http://localhost:8000 \
     --user root --pass root \
     --ns test --db test \
     init.surql
   ```

3. **Start Application:**
   ```bash
   npm run dev
   ```

4. **Test Cases:**
   - [ ] Navigate to http://localhost:3000
   - [ ] Verify general channel loads with 4 seed messages
   - [ ] Send a new message - should appear in real-time
   - [ ] Open in multiple browser tabs - verify messages sync across tabs
   - [ ] Switch to design/development channels - **Expected to fail** (no data)
   - [ ] Check browser console for duplicate key warnings

### 6.2 Database Verification

```bash
# Connect to SurrealDB CLI
surreal sql --conn http://localhost:8000 --user root --pass root --ns test --db test

# Check messages
SELECT * FROM message FETCH user, room;

# Check live query
LIVE SELECT * FROM message;
```

---

## 7. Priority Fixes

### High Priority 🔴
1. **Fix live query filtering** (Issue 2.1) - Performance & privacy issue
2. **Create missing room records** (Issue 3.1) - Breaks channel switching
3. **Document authentication requirement** (Issue 1.2) - Setup confusion

### Medium Priority 🟡
4. **Remove duplicate prevention in render** (Issue 2.2) - Once 2.1 is fixed
5. **Fix message key anti-pattern** (Issue 2.3) - React best practices
6. **Create useLiveQuery hook** (Issue 3.2) - PRD compliance
7. **Fix user data in live messages** (Issue 2.4) - UX issue

### Low Priority 🟢
8. **Update PRD framework section** (Issue 1.1) - Documentation
9. **Add error UI** (Issue 4.1) - Better UX
10. **Environment variables** (Issue 4.2) - Production readiness

---

## 8. Summary

### Alignment Score: 70%

**What's Working:**
- ✅ Core real-time messaging functionality
- ✅ SurrealDB integration with live queries
- ✅ Component architecture
- ✅ TypeScript implementation
- ✅ TailwindCSS styling

**Major Gaps:**
- ❌ Next.js instead of Vite (architectural mismatch)
- ❌ No Context API (PRD specified)
- ❌ No custom hook abstraction (PRD specified)
- ⚠️ Live query implementation has performance issues
- ⚠️ Missing database records for some channels

**Overall Assessment:**
The implementation is functional and demonstrates SurrealDB's real-time capabilities well. However, there are several deviations from the PRD specification and some logic issues that should be addressed before production use. The core technology choices (Next.js vs Vite) represent a fundamental architectural decision that needs to be aligned with stakeholders.

---

## 9. Next Steps for LLM

If you are an LLM agent tasked with fixing these issues, prioritize in this order:

1. **Immediate**: Add missing room records to database
2. **High**: Implement server-side filtering for live queries
3. **High**: Remove unnecessary deduplication code
4. **Medium**: Create `useLiveQuery` custom hook
5. **Medium**: Fix user data resolution in live query messages
6. **Documentation**: Update PRD to match implementation choices

Each issue above has a recommendation section with specific code examples. Follow those patterns for consistency with the existing codebase.
