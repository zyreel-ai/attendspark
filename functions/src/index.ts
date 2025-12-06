'use strict';
import {initializeApp, App} from 'firebase-admin/app';
import {getFirestore, FieldValue} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {
  onCall,
  HttpsError,
  CallableRequest,
} from 'firebase-functions/v2/https';
import {onDocumentWritten} from 'firebase-functions/v2/firestore';
import {logger} from 'firebase-functions';
import {verify} from 'jsonwebtoken';
import {createHmac, randomBytes} from 'crypto';

// Initialize Firebase Admin SDK
initializeApp();
const db = getFirestore();
const auth = getAuth();

/**
 * Validates the Firebase ID token.
 */
async function validateToken(request: CallableRequest) {
  if (!request.auth) {
    throw new HttpsError(
      'unauthenticated',
      'The function must be called while authenticated.'
    );
  }
  return request.auth.uid;
}

// =======================================================
//  User Management
// =======================================================

/**
 * Creates a new Firebase user and corresponding Firestore documents.
 * Intended to be called by an administrator.
 */
exports.createUser = onCall(async (request) => {
    const adminUid = await validateToken(request);
    const adminUser = await auth.getUser(adminUid);
    if (adminUser.customClaims?.role !== 'admin') {
      throw new HttpsError('permission-denied', 'Only admins can create users.');
    }

    const { email, password, displayName, role, department, year, section, roleId } = request.data;
    if (!email || !password || !displayName || !role) {
        throw new HttpsError('invalid-argument', 'Missing required user information.');
    }

    // Create Firebase Auth user
    const userRecord = await auth.createUser({
        email,
        password,
        displayName,
    });
    
    // Set custom claims for role-based access
    await auth.setCustomUserClaims(userRecord.uid, { role });

    // Create Firestore documents
    const batch = db.batch();
    const userRef = db.doc(`users/${userRecord.uid}`);
    const publicRef = db.doc(`public_profiles/${userRecord.uid}`);

    const commonData = {
        name: displayName,
        email: email,
        role: role,
        department: department || null,
        createdAt: FieldValue.serverTimestamp(),
    };
    
    const privateData: any = { ...commonData, id: userRecord.uid };
    const publicData: any = { name: displayName, role: role, department: department || null };

    if (role === 'student') {
        privateData.year = year;
        privateData.section = section;
        privateData.rollNo = roleId;
        publicData.year = year;
        publicData.section = section;
    }

    batch.set(userRef, privateData);
    batch.set(publicRef, publicData);
    
    await batch.commit();

    return { ok: true, uid: userRecord.uid };
});
