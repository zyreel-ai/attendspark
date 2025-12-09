'use client';
    
import { useState, useEffect } from 'react';
import {
  onSnapshot,
  query,
  type Query,
  type FirestoreError,
  type DocumentData,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useCollection hook.
 * @template T Type of the document data.
 */
export interface UseCollectionResult<T> {
  data: WithId<T>[] | null; // Array of document data with IDs, or null.
  isLoading: boolean;          // True if loading.
  error: FirestoreError | Error | null; // Error object, or null.
}

/**
 * React hook to subscribe to a Firestore query in real-time.
 * Handles nullable queries.
 *
 * IMPORTANT! YOU MUST MEMOIZE the inputted memoizedQuery or BAD THINGS WILL HAPPEN.
 * Use useMemoFirebase to memoize it per React guidance. Also make sure that its dependencies are stable.
 *
 * @template T Optional type for document data. Defaults to any.
 * @param {Query<DocumentData> | null | undefined} memoizedQuery - The Firestore Query. Waits if null/undefined.
 * @returns {UseCollectionResult<T>} Object with data, isLoading, error.
 */
export function useCollection<T = any>(
  memoizedQuery: Query<DocumentData> | null | undefined,
): UseCollectionResult<T> {
  type StateDataType = WithId<T>[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (memoizedQuery && !(memoizedQuery as any).__memo) {
        console.warn(
          'useCollection was passed a query that was not created with useMemoFirebase. This will cause infinite loops.'
        );
      }
    }
    if (!memoizedQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    // Optional: setData(null); // Clear previous data instantly

    const unsubscribe = onSnapshot(
      memoizedQuery,
      (querySnapshot) => {
        const documents = querySnapshot.docs.map(doc => ({ ...(doc.data() as T), id: doc.id }));
        setData(documents);
        setError(null); // Clear any previous error on successful snapshot
        setIsLoading(false);
      },
      (snapshotError: FirestoreError) => {
         let contextualError: Error | null = null;
         if (snapshotError.code === 'permission-denied') {
            contextualError = new FirestorePermissionError({
                operation: 'list',
                path: (memoizedQuery as any)._query.path.segments.join('/'),
            });
         } else {
            contextualError = snapshotError;
         }

        setError(contextualError);
        setData(null);
        setIsLoading(false);

        // trigger global error propagation
        if(contextualError instanceof FirestorePermissionError){
            errorEmitter.emit('permission-error', contextualError);
        }
      }
    );

    return () => unsubscribe();
  }, [memoizedQuery]); // Re-run if the memoizedQuery changes.

  return { data, isLoading, error };
}
