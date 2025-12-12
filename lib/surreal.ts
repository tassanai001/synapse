import Surreal from 'surrealdb';

let dbInstance: Surreal | null = null;

/**
 * Get or create a singleton SurrealDB instance
 * This ensures we maintain a single connection throughout the app lifecycle
 */
export async function getDb(): Promise<Surreal> {
  if (dbInstance) {
    return dbInstance;
  }

  // Create new instance
  dbInstance = new Surreal();

  try {
    // Connect to SurrealDB
    // Using 127.0.0.1 to avoid Docker/Node localhost resolution issues
    await dbInstance.connect('ws://127.0.0.1:8000/rpc');

    // Authenticate with root credentials (using username/password for root auth)
    await dbInstance.signin({
      username: 'root',
      password: 'root',
    });

    // Select namespace and database
    await dbInstance.use({ namespace: 'test', database: 'test' });

    console.log('✅ SurrealDB connected successfully');

    return dbInstance;
  } catch (error) {
    console.error('❌ Failed to connect to SurrealDB:', error);
    dbInstance = null;
    throw error;
  }
}

/**
 * Close the database connection
 * Call this when you need to clean up (e.g., in tests or app shutdown)
 */
export async function closeDb(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    console.log('🔌 SurrealDB connection closed');
  }
}
