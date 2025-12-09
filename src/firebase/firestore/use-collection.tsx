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
  data: WithId<T>[] | null; 
  isLoading: boolean;          
  error: FirestoreError | Error | null; 
}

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

    const unsubscribe = onSnapshot(
      memoizedQuery,
      (querySnapshot) => {
        const documents = querySnapshot.docs.map(doc => ({
          ...(doc.data() as T),
          id: doc.id,
        }));
        setData(documents);
        setError(null); 
        setIsLoading(false);
      },
      (snapshotError: FirestoreError) => {

        // -----------------------------------
        // FIXED: SAFE, ERROR-FREE PATH ACCESS
        // -----------------------------------
        const safePath =
          (memoizedQuery as any)?._query?.path?.canonicalString?.() ??
          "unknown-path";

        let contextualError: Error | null = null;

        if (snapshotError.code === 'permission-denied') {
          contextualError = new FirestorePermissionError({
            operation: 'list',
            path: safePath,
          });
        } else {
          contextualError = snapshotError;
        }

        setError(contextualError);
        setData(null);
        setIsLoading(false);

        if (contextualError instanceof FirestorePermissionError) {
          errorEmitter.emit('permission-error', contextualError);
        }
      }
    );

    return () => unsubscribe();
  }, [memoizedQuery]);

  return { data, isLoading, error };
}
