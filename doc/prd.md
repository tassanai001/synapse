# Product Requirements Document (PRD) - Updated

**Project Name:** SurrealChat (React Version)
**Stack:** React, SurrealDB

## 1\. Tech Stack (Updated)

  * **Frontend Framework:** React (สร้างด้วย Vite)
  * **Language:** TypeScript
  * **Styling:** TailwindCSS (เพื่อความรวดเร็วในการจัด Layout)
  * **Database Library:** `surrealdb.js` (Official Client)

## 2\. Key Features Implementation (React Perspective)

### 2.1 Connection & State Management

ใน React เราจะไม่ใช้การจัดการ State ที่ซับซ้อนอย่าง Redux ในเวอร์ชัน MVP เราจะใช้:

  * `Context API`: เพื่อส่งตัวแปร connection `db` ไปทั่วทั้งแอป
  * `useState` + `useEffect`: สำหรับจัดการข้อมูลแชทที่วิ่งเข้ามาแบบ Real-time

### 2.2 Real-time Messaging (The Hook)

เราจะเปลี่ยนจากการใช้ Stream ของ Flutter มาเป็น **Custom Hook** ใน React แทน เช่น `useLiveQuery`

-----

## 3\. Implementation Guide (React)

นี่คือหัวใจสำคัญของการทำแอปนี้ด้วย React ครับ ผมเขียนเป็น Snippet ให้ดูเลยว่ามันสั้นขนาดไหน

### Step 1: ติดตั้ง Library

```bash
npm install surrealdb.js
```

### Step 2: สร้าง Connection (db.ts)

```typescript
import Surreal from 'surrealdb.js';

const db = new Surreal();

export const connectDB = async () => {
  try {
    // เชื่อมต่อผ่าน WebSocket
    await db.connect('ws://localhost:8000/rpc', {
      namespace: 'test',
      database: 'test',
    });
  } catch (err) {
    console.error('Failed to connect to SurrealDB:', err);
  }
};

export default db;
```

### Step 3: เขียนหน้า Chat Room (ChatRoom.tsx)

นี่คือส่วนที่ทำ **Live Update** ครับ สังเกตว่าเราใช้ `db.live()` ง่ายๆ เลย

```tsx
import { useState, useEffect } from 'react';
import db from './db';

export default function ChatRoom() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    // 1. โหลดข้อความเก่าก่อน
    const fetchOldMessages = async () => {
      const result = await db.select('message'); // หรือ query order by time
      setMessages(result);
    };
    fetchOldMessages();

    // 2. พระเอกของเรา: Live Query (Subscribe การเปลี่ยนแปลง)
    // เมื่อมีใคร create/update/delete ใน table 'message' callback นี้จะทำงาน
    const liveQueryUuid = db.live('message', (action, result) => {
      if (action === 'CREATE') {
        setMessages((prev) => [...prev, result]); // เอาข้อความใหม่แปะต่อท้าย
      }
    });

    // Cleanup: ยกเลิกการ subscribe เมื่อปิดหน้านี้
    return () => {
       db.kill(liveQueryUuid);
    };
  }, []);

  const sendMessage = async () => {
    await db.create('message', {
      content: input,
      created_at: new Date().toISOString(),
      // user, room ใส่ตาม logic auth
    });
    setInput('');
  };

  return (
    <div className="p-4">
      <div className="h-96 overflow-y-auto border p-2 mb-4">
        {messages.map((msg) => (
          <div key={msg.id} className="mb-2">
            <span className="font-bold">{msg.user}: </span>
            {msg.content}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="border p-2 flex-1"
          placeholder="พิมพ์ข้อความ..."
        />
        <button onClick={sendMessage} className="bg-blue-500 text-white p-2">
          Send
        </button>
      </div>
    </div>
  );
}
```