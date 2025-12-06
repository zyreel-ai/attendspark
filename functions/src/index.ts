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

const JWT_SECRET =
  process.env.JWT_SECRET || 'your-super-secret-jwt-key-that-is-long';
const HMAC_SECRET =
  process.env.HMAC_SECRET || 'your-super-secret-hmac-key-for-sessions';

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
//  Timetable Automation Functions
// =======================================================

exports.onTimetableChange = onDocumentWritten('timetable/{classId}', async (event) => {
    const classId = event.params.classId;
    const afterData = event.data?.after.data();
    const beforeData = event.data?.before.data();

    // Determine the action type
    let action: 'timetable_created' | 'timetable_updated' | 'timetable_deleted' | null = null;
    if (!beforeData && afterData) {
        action = 'timetable_created';
    } else if (beforeData && afterData) {
        action = 'timetable_updated';
    } else if (beforeData && !afterData) {
        action = 'timetable_deleted';
    }

    if (action) {
      const dataForLog = afterData || beforeData; // Use new data if available, otherwise old data for context
       await db.collection('audit_logs').add({
            action: action,
            actorId: 'system' , // In a real app, you'd get this from the request or auth context
            targetType: 'timetable',
            targetId: classId,
            meta: {
                subject: dataForLog.subject,
                department: dataForLog.department,
                facultyName: dataForLog.facultyName,
                dayOfWeek: dataForLog.dayOfWeek,
                startTime: dataForLog.startTime,
            },
            createdAt: FieldValue.serverTimestamp(),
        });
    }

    // If the document was deleted, we might want to handle cleanup. For now, we'll focus on create/update.
    if (!afterData) {
        logger.info(`Timetable class ${classId} was deleted. No further action taken.`);
        return;
    }
    
    // --- 1. Clash Detection ---
    const { dayOfWeek, startTime, endTime, facultyId, roomId, section, department, year } = afterData;
    
    // Check for faculty clash
    const facultyClashQuery = await db.collection('timetable')
      .where('dayOfWeek', '==', dayOfWeek)
      .where('facultyId', '==', facultyId)
      .where('startTime', '<', endTime) // Check for overlapping times
      .get();
      
    // Check for room clash
    const roomClashQuery = await db.collection('timetable')
      .where('dayOfWeek', '==', dayOfWeek)
      .where('roomId', '==', roomId)
      .where('startTime', '<', endTime)
      .get();
      
    // Check for section clash
     const sectionClashQuery = await db.collection('timetable')
      .where('dayOfWeek', '==', dayOfWeek)
      .where('department', '==', department)
      .where('year', '==', year)
      .where('section', '==', section)
      .where('startTime', '<', endTime)
      .get();
      
    const clashPromises: Promise<any>[] = [];
    
    const checkAndLogClash = (querySnapshot: FirebaseFirestore.QuerySnapshot, type: string) => {
        querySnapshot.forEach(doc => {
            // Ensure we are not clashing with the same document and that the times truly overlap
            if (doc.id !== classId && doc.data().endTime > startTime) {
                const clash = {
                    classId: classId,
                    conflictingClassId: doc.id,
                    type: type,
                    message: `${type.charAt(0).toUpperCase() + type.slice(1)} conflict for ${type === 'faculty' ? afterData.facultyName : type === 'room' ? afterData.roomCode : `Sec ${section}`} at ${startTime}`,
                    department: department,
                    resolved: false,
                    detectedAt: FieldValue.serverTimestamp(),
                };
                clashPromises.push(db.collection('clashes').add(clash));
            }
        });
    };
    
    checkAndLogClash(facultyClashQuery, 'faculty');
    checkAndLogClash(roomClashQuery, 'room');
    checkAndLogClash(sectionClashQuery, 'section');
    
    if (clashPromises.length > 0) {
        logger.warn(`Detected ${clashPromises.length} clashes for class ${classId}.`);
        await Promise.all(clashPromises);
    }

    // --- 2. Real-time Propagation (Simplified for this example) ---
    // In a full system, you would query for all students in the section and update their personal timetables.
    // For now, we'll log that the propagation would happen.
    logger.info(`Propagating changes for timetable entry ${classId} to faculty ${facultyId} and students in ${department} ${year}-${section}.`);

    return;
});


// =======================================================
//  Chat System Functions
// =======================================================

exports.onMessageCreate = onDocumentWritten('rooms/{roomId}/messages/{messageId}', async (event) => {
    const snap = event.data?.after;
    if (!snap) {
        console.log("No data associated with the event (likely a delete).");
        return;
    }
    const message = snap.data();
    const roomId = event.params.roomId;

    // 1. Update the parent room's lastMessage field
    const roomRef = db.doc(`rooms/${roomId}`);
    await roomRef.update({
        lastMessage: message.text || 'Attachment',
        lastMessageAt: message.createdAt || FieldValue.serverTimestamp(),
    });

    // 2. Increment unread counters and send notifications (simulated)
    logger.info(`New message in room ${roomId}. Sending notifications...`);


    // 3. Create an audit log entry
    await db.collection('audit_logs').add({
        action: 'message_created',
        actorId: message.senderId,
        targetType: 'room',
        targetId: roomId,
        meta: {messageId: snap.id},
        createdAt: FieldValue.serverTimestamp(),
    });
});


// =======================================================
//  Attendance Session and Verification
// =======================================================

/**
 * Creates a new attendance session.
 */
exports.startSession = onCall(async request => {
  const facultyUid = await validateToken(request);
  const {scheduleId, roomId, ttlMinutes = 10} = request.data;

  if (!scheduleId || !roomId) {
    throw new HttpsError(
      'invalid-argument',
      'scheduleId and roomId are required.'
    );
  }

  // Fetch schedule details
  const scheduleDoc = await db.doc(`timetable/${scheduleId}`).get();
  if (!scheduleDoc.exists) {
    throw new HttpsError('not-found', 'Class schedule not found.');
  }
  const scheduleData = scheduleDoc.data()!;
  if (scheduleData.facultyId !== facultyUid) {
    throw new HttpsError('permission-denied', 'You cannot start this class.');
  }

  const sessionId = db.collection('sessions').doc().id;
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + ttlMinutes * 60 * 1000);
  const codeText = randomBytes(3).toString('hex').toUpperCase();

  const payload = {
    sessionId,
    scheduleId,
    codeText,
    issuedAt: issuedAt.toISOString(),
  };
  const sig = createHmac('sha256', HMAC_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');

  const sessionData = {
    ...scheduleData,
    id: sessionId,
    scheduleId,
    roomId,
    facultyId: facultyUid,
    issuedAt: issuedAt,
    expiresAt: expiresAt,
    status: 'active',
    codeText,
    sig,
    regenCount: 0,
  };

  await db.doc(`sessions/${sessionId}`).set(sessionData);

  return {ok: true, sessionId};
});

/**
 * Regenerates the code for an existing active session.
 */
exports.regenerateCode = onCall(async request => {
  const facultyUid = await validateToken(request);
  const {sessionId} = request.data;

  const sessionRef = db.doc(`sessions/${sessionId}`);
  const sessionDoc = await sessionRef.get();

  if (!sessionDoc.exists) throw new HttpsError('not-found', 'Session not found.');
  if (sessionDoc.data()?.facultyId !== facultyUid) throw new HttpsError('permission-denied', 'Not your session.');
  if (sessionDoc.data()?.status !== 'active') throw new HttpsError('failed-precondition', 'Session is not active.');

  const newCodeText = randomBytes(3).toString('hex').toUpperCase();
  const issuedAt = new Date();
  const newPayload = {
    sessionId,
    scheduleId: sessionDoc.data()?.scheduleId,
    codeText: newCodeText,
    issuedAt: issuedAt.toISOString(), // new issue time
  };
  const newSig = createHmac('sha256', HMAC_SECRET)
    .update(JSON.stringify(newPayload))
    .digest('hex');
  
  await sessionRef.update({
    codeText: newCodeText,
    sig: newSig,
    regenCount: FieldValue.increment(1),
    issuedAt: issuedAt,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000) // Extend expiry
  });

  return {ok: true, newCode: newCodeText};
});

/**
 * Ends an active attendance session.
 */
exports.endSession = onCall(async (request) => {
  const facultyUid = await validateToken(request);
  const {sessionId} = request.data;
  const sessionRef = db.doc(`sessions/${sessionId}`);
  const sessionDoc = await sessionRef.get();

  if (!sessionDoc.exists) throw new HttpsError('not-found', 'Session not found.');
  if (sessionDoc.data()?.facultyId !== facultyUid) throw new HttpsError('permission-denied', 'Not your session.');
  
  await sessionRef.update({status: 'ended'});

  return {ok: true};
});

/**
 * Core function for a student to mark their attendance.
 */
exports.verifyAttendance = onCall(async request => {
  const studentUid = await validateToken(request);
  const {qrJson, evidence} = request.data;

  if (!qrJson || !evidence) {
    throw new HttpsError('invalid-argument', 'Missing QR data or evidence.');
  }
  
  const qrData = JSON.parse(qrJson);
  
  const {sessionId} = qrData;
  const sessionRef = db.doc(`sessions/${sessionId}`);
  const sessionDoc = await sessionRef.get();
  
  if (!sessionDoc.exists || sessionDoc.data()?.status !== 'active') {
    throw new HttpsError('failed-precondition', 'Session is inactive or does not exist.');
  }
  
  // Anti-Proxy Check: Device Binding
  const deviceId = evidence.deviceId;
  if (!deviceId) {
      throw new HttpsError('invalid-argument', 'Device ID is missing from evidence.');
  }

  const deviceIndexRef = db.doc(`device_index/${deviceId}`);
  const deviceIndexDoc = await deviceIndexRef.get();
  let status: 'present' | 'flagged' = 'present';

  if (deviceIndexDoc.exists) {
      if (deviceIndexDoc.data()?.userId !== studentUid) {
          // Device is bound to another user - CRITICAL PROXY ATTEMPT
          await db.collection('Proxy_Alerts').add({
              studentId: studentUid,
              sessionId: sessionId,
              reason: `Device ID ${deviceId.substring(0,8)}... already bound to user ${deviceIndexDoc.data()?.userId.substring(0,6)}...`,
              level: 'Critical',
              status: 'pending',
              timestamp: FieldValue.serverTimestamp(),
              evidence: evidence,
          });
          status = 'flagged'; // Mark attendance as flagged for review
      }
  } else {
      // First time this device is seen. Bind it.
      const batch = db.batch();
      // 1. Add to the global device index
      batch.set(deviceIndexRef, { userId: studentUid, lastUsed: FieldValue.serverTimestamp() });
      // 2. Add to the user's private list of devices
      const userDeviceRef = db.doc(`users/${studentUid}/devices/${deviceId}`);
      batch.set(userDeviceRef, { boundOn: FieldValue.serverTimestamp(), lastUsed: FieldValue.serverTimestamp() });
      await batch.commit();
  }


  // Record Attendance
  const attendanceRef = db.doc(`sessions/${sessionId}/attendance/${studentUid}`);
  const { subject, courseCode, facultyId, facultyName } = sessionDoc.data()!;
  
  await attendanceRef.set({
    studentId: studentUid,
    timestamp: FieldValue.serverTimestamp(),
    status: status, // Use the status determined by the device binding check
    score: status === 'present' ? 1.0 : 0.0, // Placeholder score
    evidence: evidence,
    // Denormalize session info for easier analytics
    subject,
    courseCode,
    facultyId,
    facultyName,
    sessionId,
  }, { merge: true });

  if (status === 'flagged') {
      return {ok: true, message: 'Attendance marked but has been flagged for review due to a device mismatch.'};
  }

  return {ok: true, message: 'Attendance marked successfully.'};
});

/**
 * Allows faculty to manually mark attendance for an entire class.
 */
exports.manualMark = onCall(async request => {
    const facultyUid = await validateToken(request);
    const { classId, attendanceData, reason } = request.data;
    
    if (!classId || !attendanceData || !Array.isArray(attendanceData) || !reason) {
        throw new HttpsError('invalid-argument', 'Missing required parameters.');
    }
    
    // Create a "manual" session
    const scheduleDoc = await db.doc(`timetable/${classId}`).get();
    if (!scheduleDoc.exists) throw new HttpsError('not-found', 'Class schedule not found.');
    const scheduleData = scheduleDoc.data()!;
    if (scheduleData.facultyId !== facultyUid) throw new HttpsError('permission-denied', 'Not your class.');

    const sessionId = db.collection('sessions').doc().id;
    await db.doc(`sessions/${sessionId}`).set({
        ...scheduleData,
        id: sessionId,
        scheduleId: classId,
        issuedAt: FieldValue.serverTimestamp(),
        status: 'ended', // Manual sessions are ended immediately
        mode: 'manual-entry',
        reason,
    });
    
    // Write attendance records
    const batch = db.batch();
    const attendanceCollection = db.collection(`sessions/${sessionId}/attendance`);

    for(const record of attendanceData) {
        if(record.studentId && ['present', 'absent'].includes(record.status)) {
            const docRef = attendanceCollection.doc(record.studentId);
            batch.set(docRef, {
                studentId: record.studentId,
                timestamp: FieldValue.serverTimestamp(),
                status: record.status,
                evidence: { type: 'manual', reason },
                 // Denormalize session info
                subject: scheduleData.subject,
                courseCode: scheduleData.courseCode,
                facultyId: facultyUid,
                facultyName: scheduleData.facultyName,
                sessionId,
            });
        }
    }
    
    await batch.commit();
    return { ok: true, sessionId };
});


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
