'use client';

import { useEffect, useRef, useState } from 'react';
import { getDb } from '@/lib/surreal';

interface UseLiveQueryOptions<T extends { id: string } = any> {
  table: string;
  filter?: (item: T) => boolean;
  fetchFields?: string; // e.g., 'user,room' for FETCH
  initialQuery?: string; // Custom initial query if needed
}

/**
 * Custom hook for SurrealDB live queries
 * Provides real-time data updates with automatic deduplication
 *
 * @param options - Configuration for the live query
 * @returns Object with data, loading state, and error
 *
 * @example
 * ```typescript
 * const { data: messages, loading, error } = useLiveQuery({
 *   table: 'message',
 *   filter: (msg: Message) => msg.room === 'room:general',
 *   fetchFields: 'user,room'
 * });
 * ```
 */
export function useLiveQuery<T extends { id: string } = any>(options: UseLiveQueryOptions<T>) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const liveQueryRef = useRef<any>(null);
  const processedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        // Clear data and processed IDs when options change
        setData([]);
        processedIds.current.clear();
        setLoading(true);
        setError(null);

        const db = await getDb();

        // Build initial query
        let query: string;
        if (options.initialQuery) {
          query = options.initialQuery;
        } else {
          query = `SELECT * FROM ${options.table}`;
          if (options.fetchFields) {
            query += ` FETCH ${options.fetchFields}`;
          }
        }

        const result = await db.query<[{ result: T[] }]>(query);

        if (isMounted && result && result[0] && result[0].result) {
          setData(result[0].result);
          // Track processed IDs for deduplication
          processedIds.current.clear();
          result[0].result.forEach((item: any) => {
            if (item.id) {
              processedIds.current.add(item.id);
            }
          });
        }

        // Clean up previous live query
        if (liveQueryRef.current) {
          await db.kill(liveQueryRef.current);
          liveQueryRef.current = null;
        }

        // Set up live query for real-time updates
        const liveQueryUuid = await db.live(options.table, (...queryData) => {
          const [action, result] = queryData as [string, unknown];

          if (action === 'CREATE' && typeof result === 'object' && result !== null) {
            const item = result as T;

            // Apply filter if provided
            if (options.filter && !options.filter(item)) {
              return;
            }

            // Deduplicate using processed IDs - check before adding
            if (item.id && !processedIds.current.has(item.id)) {
              processedIds.current.add(item.id);
              setData((prev) => {
                // Double-check to prevent duplicates in state
                const exists = prev.some((d) => d.id === item.id);
                if (exists) {
                  return prev;
                }
                return [...prev, item];
              });
            }
          } else if (action === 'UPDATE' && typeof result === 'object' && result !== null) {
            const item = result as T;
            setData((prev) => prev.map((d) => (d.id === item.id ? item : d)));
          } else if (action === 'DELETE' && typeof result === 'object' && result !== null) {
            const item = result as T;
            setData((prev) => prev.filter((d) => d.id !== item.id));
            processedIds.current.delete(item.id);
          }
        });

        if (isMounted) {
          liveQueryRef.current = liveQueryUuid;
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
          console.error('Live query error:', err);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    // Cleanup on unmount or deps change
    return () => {
      isMounted = false;
      if (liveQueryRef.current) {
        getDb().then((db) => {
          db.kill(liveQueryRef.current);
        });
        liveQueryRef.current = null;
      }
    };
  }, [options.table, JSON.stringify(options.filter), options.initialQuery, options.fetchFields]);

  return { data, loading, error };
}
