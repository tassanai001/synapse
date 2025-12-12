-- ===============================================
-- SurrealChat Database Initialization Script
-- ===============================================

-- Create tables with proper schema
DEFINE TABLE user SCHEMAFULL;
DEFINE TABLE room SCHEMAFULL;
DEFINE TABLE message SCHEMAFULL;

-- Define fields for user table
DEFINE FIELD name ON user TYPE string;
DEFINE FIELD title ON user TYPE string;
DEFINE FIELD status ON user TYPE string;
DEFINE FIELD created_at ON user TYPE datetime DEFAULT time::now();

-- Define fields for room table
DEFINE FIELD name ON room TYPE string;
DEFINE FIELD type ON room TYPE string;
DEFINE FIELD created_at ON room TYPE datetime DEFAULT time::now();

-- Define fields for message table
DEFINE FIELD content ON message TYPE string;
DEFINE FIELD created_at ON message TYPE datetime DEFAULT time::now();
DEFINE FIELD user ON message TYPE record<user>;
DEFINE FIELD room ON message TYPE record<room>;

-- Create indexes for better query performance
DEFINE INDEX message_user_idx ON message FIELDS user;
DEFINE INDEX message_room_idx ON message FIELDS room;
DEFINE INDEX message_created_at_idx ON message FIELDS created_at;

-- ===============================================
-- PERMISSIONS (Public access for MVP)
-- ===============================================

-- NOTE: Permissions are configured differently in SurrealDB v2.x
-- For this MVP, we're using the root user which has full access
-- You should implement proper authentication and authorization in production
--
-- To add permissions later, use syntax like:
-- DEFINE TABLE user PERMISSIONS FOR SELECT FULL;
-- DEFINE TABLE user PERMISSIONS FOR CREATE FULL;
-- DEFINE TABLE user PERMISSIONS FOR UPDATE FULL;
-- DEFINE TABLE user PERMISSIONS FOR DELETE FULL;
--
-- Or with WHERE clauses for row-level security:
-- DEFINE TABLE message PERMISSIONS FOR SELECT WHERE user = $auth.id;

-- ===============================================
-- Create initial data
-- ===============================================

-- Create default user
CREATE user:me CONTENT {
  name: 'Alex Morgan',
  title: 'Product Manager',
  status: 'online'
};

-- Create additional users
CREATE user:sarah CONTENT {
  name: 'Sarah Chen',
  title: 'Senior Designer',
  status: 'online'
};

CREATE user:mike CONTENT {
  name: 'Mike Torres',
  title: 'Backend Engineer',
  status: 'offline'
};

CREATE user:emma CONTENT {
  name: 'Emma Wilson',
  title: 'Frontend Developer',
  status: 'online'
};

-- Create default room
CREATE room:general CONTENT {
  name: 'general',
  type: 'channel'
};

-- Create additional channels
CREATE room:design CONTENT {
  name: 'design',
  type: 'channel'
};

CREATE room:development CONTENT {
  name: 'development',
  type: 'channel'
};

CREATE room:random CONTENT {
  name: 'random',
  type: 'channel'
};

-- Create sample messages
CREATE message:001 CONTENT {
  content: 'Hey team! Ready for the sprint planning meeting?',
  created_at: '2025-12-12T09:00:00Z',
  user: user:sarah,
  room: room:general
};

CREATE message:002 CONTENT {
  content: 'Absolutely! I just finished the API documentation.',
  created_at: '2025-12-12T09:01:00Z',
  user: user:mike,
  room: room:general
};

CREATE message:003 CONTENT {
  content: 'Great! I\'ll review it before the meeting. Thanks Mike!',
  created_at: '2025-12-12T09:02:00Z',
  user: user:emma,
  room: room:general
};

CREATE message:004 CONTENT {
  content: 'Perfect! See you all at 10 AM in the conference room.',
  created_at: '2025-12-12T09:03:00Z',
  user: user:me,
  room: room:general
};
