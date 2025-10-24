'use client';

import { useState, useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * An invisible component that listens for globally emitted 'permission-error' events.
 * It throws any received error to be caught by Next.js's global-error.tsx.
 */
export function FirebaseErrorListener() {
  // This component will now be rendered inside FirebaseProvider, so no need for its own logic.
  // The logic has been moved to non-blocking-updates and the useCollection/useDoc hooks
  // to directly emit errors.
  return null;
}
