
'use client';

import { useState, useEffect } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
  FirestoreError,
  QuerySnapshot,
  CollectionReference,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
export type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useCollection hook.
 */
export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

/**
 * React hook to subscribe to a Firestore collection or query in real-time.
 * Handles permission errors gracefully and provides clear error states.
 * 
 * IMPORTANT: The input query must be memoized using useMemoFirebase to prevent unnecessary re-subscriptions.
 * 
 * @param memoizedTargetRefOrQuery - Memoized CollectionReference or Query
 * @returns Object containing data, loading state, and error state
 */
export function useCollection<T = any>(
  memoizedTargetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData> | null | undefined
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    // If no query is provided, clear the state
    if (!memoizedTargetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      memoizedTargetRefOrQuery,
      (snapshot: QuerySnapshot<DocumentData>) => {
        // Successfully received data
        const results: WithId<T>[] = [];
        for (const doc of snapshot.docs) {
          results.push({ ...(doc.data() as T), id: doc.id });
        }
        setData(results);
        setError(null);
        setIsLoading(false);
      },
      (snapshotError: FirestoreError) => {
        let contextualError: Error | null = null;

        // Handle permission denied errors specifically
        if (snapshotError.code === 'permission-denied') {
          // Extract the path from the query for better error context
          let path = 'unknown path';
          try {
            if ('path' in memoizedTargetRefOrQuery) {
              // This works for CollectionReference
              path = (memoizedTargetRefOrQuery as any).path;
            } else if ('_query' in memoizedTargetRefOrQuery && (memoizedTargetRefOrQuery as any)._query.path) {
                // This is a common internal property for Query objects
                path = (memoizedTargetRefOrQuery as any)._query.path.toString();
            }
          } catch {
             // Fallback if path extraction fails
          }

          contextualError = new FirestorePermissionError({
            operation: 'list',
            path,
          });
          
          // Emit the permission error for centralized error handling
          errorEmitter.emit('permission-error', contextualError);
        } else {
          // For other types of errors, preserve the original error
          contextualError = snapshotError;
        }

        setError(contextualError);
        setData(null);
        setIsLoading(false);
      }
    );

    // Cleanup function to unsubscribe from the snapshot listener
    return () => {
      unsubscribe();
    };
  }, [memoizedTargetRefOrQuery]);

  return { data, isLoading, error };
}
