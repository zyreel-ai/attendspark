
'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  CollectionReference,
  DocumentReference,
  SetOptions,
  writeBatch,
  WriteBatch,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import {FirestorePermissionError} from '@/firebase/errors';

/**
 * Initiates a setDoc operation for a document reference.
 * Returns a promise that resolves on success or rejects on failure.
 */
export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options: SetOptions): Promise<void> {
  const promise = setDoc(docRef, data, options);
  promise.catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: docRef.path,
        operation: 'write', // or 'create'/'update' based on options
        requestResourceData: data,
      })
    )
  });
  return promise;
}


/**
 * Initiates an addDoc operation for a collection reference.
 * Returns the Promise for the new doc ref.
 */
export function addDocumentNonBlocking(colRef: CollectionReference, data: any): Promise<DocumentReference> {
  const promise = addDoc(colRef, data);
  promise.catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: colRef.path,
          operation: 'create',
          requestResourceData: data,
        })
      )
    });
  return promise;
}


/**
 * Initiates an updateDoc operation for a document reference.
 * It uses setDoc with merge:true to be more resilient, creating the document if it doesn't exist.
 * Returns a promise that resolves on success or rejects on failure.
 */
export function updateDocumentNonBlocking(docRef: DocumentReference, data: any): Promise<void> {
  // Use set with merge:true instead of update to prevent errors on non-existent documents.
  const promise = setDoc(docRef, data, { merge: true });
  promise.catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      )
    });
  return promise;
}


/**
 * Initiates a deleteDoc operation for a document reference.
 * Returns a promise that resolves on success or rejects on failure.
 */
export function deleteDocumentNonBlocking(docRef: DocumentReference): Promise<void> {
  const promise = deleteDoc(docRef);
  promise.catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        })
      )
    });
  return promise;
}

/**
 * Commits a write batch.
 * Returns a promise that resolves on success or rejects on failure.
 */
export function commitBatchNonBlocking(batch: WriteBatch): Promise<void> {
    const promise = batch.commit();
    promise.catch(error => {
        // Batch errors are generic and don't easily map to a single path.
        // A more sophisticated error handler could be implemented here if needed.
        console.error("Firestore batch commit failed:", error);
    });
    return promise;
}

    