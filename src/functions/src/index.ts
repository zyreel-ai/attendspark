'use strict';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore, FieldValue} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {
  onCall,
  HttpsError,
  CallableRequest,
} from 'firebase-functions/v2/https';
import * as functions from 'firebase-functions';
import {logger} from 'firebase-functions';
import Razorpay from 'razorpay';
import {createHmac} from 'crypto';
import * as jwt from 'jsonwebtoken';

// Initialize Firebase Admin SDK
initializeApp();
const db = getFirestore();
const auth = getAuth();


// IMPORTANT: Set these in your Firebase environment
// firebase functions:config:set razorpay.key_id="YOUR_KEY_ID"
// firebase functions:config:set razorpay.key_secret="YOUR_KEY_SECRET"
// firebase functions:config:set jwt.secret="A_VERY_SECURE_SECRET_KEY"
const razorpay = new Razorpay({
    key_id: functions.config().razorpay?.key_id,
    key_secret: functions.config().razorpay?.key_secret,
});
const JWT_SECRET = functions.config().jwt?.secret;

/**
 * Validates the Firebase ID token for callable functions.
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

exports.createUser = onCall(async (request) => {
    const adminUid = await validateToken(request);
    const adminUserDoc = await db.doc(`users/${adminUid}`).get();
    
    if (!adminUserDoc.exists() || adminUserDoc.data()?.role !== 'admin') {
      throw new HttpsError('permission-denied', 'Only admins can create users.');
    }

    const { email, password, displayName, role, department, year, section, roleId, designation } = request.data;
    if (!email || !password || !displayName || !role) {
        throw new HttpsError('invalid-argument', 'Missing required user information.');
    }

    const userRecord = await auth.createUser({
        email,
        password,
        displayName,
    });
    
    await auth.setCustomUserClaims(userRecord.uid, { role });

    const batch = db.batch();
    const userRef = db.doc(`users/${userRecord.uid}`);
    const publicRef = db.doc(`public_profiles/${userRecord.uid}`);
    
    const auditLogRef = db.collection('audit_logs').doc();
    batch.set(auditLogRef, {
        action: 'user.create',
        actorId: adminUid,
        targetType: 'user',
        targetId: userRecord.uid,
        meta: { displayName, email, role },
        createdAt: FieldValue.serverTimestamp()
    });

    const commonData: any = {
        id: userRecord.uid,
        name: displayName,
        email: email,
        role: role,
        department: department || null,
        createdAt: FieldValue.serverTimestamp(),
    };
    
    const publicData: any = { name: displayName, role: role, department: department || null };

    if (role === 'student') {
        commonData.year = year;
        commonData.section = section;
        commonData.rollNo = roleId;
        publicData.year = year;
        publicData.section = section;
    } else if (role === 'admin' || role === 'faculty') {
        if (designation) {
            commonData.designation = designation;
            publicData.designation = designation;
        }
    }

    batch.set(userRef, commonData);
    batch.set(publicRef, publicData);
    
    await batch.commit();

    return { ok: true, uid: userRecord.uid };
});

// =======================================================
//  Fee & Payment Management
// =======================================================

exports.createRazorpayOrder = onCall(async (request) => {
    const studentUid = await validateToken(request);
    const { invoiceId, amount } = request.data; // amount in INR

    if (!invoiceId || !amount) {
        throw new HttpsError('invalid-argument', 'Invoice ID and amount are required.');
    }

    const invoiceRef = db.doc(`fee_invoices/${invoiceId}`);
    const invoiceSnap = await invoiceRef.get();

    if (!invoiceSnap.exists() || invoiceSnap.data()?.studentId !== studentUid) {
        throw new HttpsError('not-found', 'Invoice not found or does not belong to the user.');
    }

    const options = {
        amount: amount * 100, // Razorpay expects amount in paise
        currency: 'INR',
        receipt: `receipt_invoice_${invoiceId}`,
        notes: {
            invoiceId: invoiceId,
            studentId: studentUid
        }
    };

    try {
        const order = await razorpay.orders.create(options);
        return { orderId: order.id, keyId: functions.config().razorpay?.key_id };
    } catch (error) {
        logger.error('Razorpay order creation failed:', error);
        throw new HttpsError('internal', 'Could not create payment order.');
    }
});

exports.verifyPaymentSignature = onCall(async (request) => {
    await validateToken(request);
    const { order_id, payment_id, signature } = request.data;
    
    const body = order_id + "|" + payment_id;
    const keySecret = functions.config().razorpay?.key_secret;
    if (!keySecret) {
        throw new HttpsError('internal', 'Razorpay key secret is not configured.');
    }
    
    const expectedSignature = createHmac('sha256', keySecret)
                                .update(body.toString())
                                .digest('hex');

    if (expectedSignature === signature) {
        return { status: "success" };
    } else {
        throw new HttpsError('invalid-argument', 'Invalid payment signature.');
    }
});


exports.razorpayWebhook = functions.https.onRequest(async (req, res) => {
    const secret = functions.config().razorpay?.key_secret;
    if (!secret) {
        logger.error('Razorpay webhook secret is not configured.');
        return res.status(500).send('Webhook secret missing.');
    }
    const signature = req.headers['x-razorpay-signature'];

    if (!signature) {
        return res.status(400).send('Signature missing.');
    }

    const shasum = createHmac('sha256', secret);
    shasum.update(JSON.stringify(req.body));
    const digest = shasum.digest('hex');

    if (digest !== signature) {
        logger.warn('Webhook signature mismatch');
        return res.status(403).send('Invalid signature');
    }

    const event = req.body;
    logger.info('Received Razorpay webhook:', event);
    
    if (event.event === 'payment.captured') {
        const paymentEntity = event.payload.payment.entity;
        const invoiceId = paymentEntity.notes.invoiceId;
        const studentId = paymentEntity.notes.studentId;
        const amountPaid = paymentEntity.amount / 100;

        const batch = db.batch();
        
        const auditLogRef = db.collection('audit_logs').doc();
        batch.set(auditLogRef, {
            action: 'payment.captured',
            actorId: studentId,
            targetType: 'fee_payment',
            targetId: paymentEntity.id,
            meta: { gateway: 'razorpay', amount: amountPaid, invoiceId, },
            createdAt: FieldValue.serverTimestamp()
        });

        const paymentRef = db.collection('fee_payments').doc(paymentEntity.id);
        batch.set(paymentRef, {
            invoiceId,
            studentId,
            gateway: 'razorpay',
            gatewayPaymentId: paymentEntity.id,
            gatewayOrderId: paymentEntity.order_id,
            gatewayStatus: paymentEntity.status,
            amount: amountPaid,
            currency: paymentEntity.currency,
            createdAt: FieldValue.serverTimestamp(),
            verified: true,
            gatewayPayload: paymentEntity
        });

        const invoiceRef = db.doc(`fee_invoices/${invoiceId}`);
        const invoiceSnap = await invoiceRef.get();
        if (invoiceSnap.exists()) {
            const invoiceData = invoiceSnap.data()!;
            const newAmountPaid = (invoiceData.amountPaid || 0) + amountPaid;
            const newStatus = newAmountPaid >= invoiceData.amountDue ? 'paid' : 'partial';

            batch.update(invoiceRef, { amountPaid: newAmountPaid, status: newStatus });
            
            const receiptRef = db.collection('fee_receipts').doc();
            batch.set(receiptRef, {
                paymentId: paymentEntity.id,
                invoiceId: invoiceId,
                studentId: studentId,
                amount: amountPaid,
                createdAt: FieldValue.serverTimestamp()
            });
        }
        
        await batch.commit();
        logger.info(`Successfully processed payment ${paymentEntity.id} for invoice ${invoiceId}`);
    }

    res.status(200).send('OK');
});

exports.submitFeeAdjustmentRequest = onCall(async (request) => {
    const studentUid = await validateToken(request);
    const { requestType, reason } = request.data;
    
    if (!requestType || !reason) {
        throw new HttpsError('invalid-argument', 'Request type and reason are required.');
    }
    
    try {
        const adjustmentRef = db.collection('fee_adjustments').doc();
        await adjustmentRef.set({
            studentId: studentUid,
            requestType,
            reason,
            status: 'Pending',
            currentApprover: 'Dean', // First level of approval
            createdAt: FieldValue.serverTimestamp(),
            requestedBy: studentUid
        });
        
        return { ok: true, id: adjustmentRef.id };
    } catch (error) {
        logger.error('Fee adjustment submission failed:', error);
        throw new HttpsError('internal', 'Could not submit fee adjustment request.');
    }
});

// =======================================================
//  Attendance & Session Management
// =======================================================
function generateCode(length = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

exports.startSession = onCall(async (request) => {
    const facultyId = await validateToken(request);
    const { scheduleId, ttlMinutes } = request.data;

    if (!scheduleId || !ttlMinutes) {
        throw new HttpsError('invalid-argument', 'Missing schedule ID or TTL.');
    }
    if (!JWT_SECRET) {
        throw new HttpsError('internal', 'Server is not configured for signing tokens.');
    }

    const classDocRef = db.doc(`timetable/${scheduleId}`);
    const classDocSnap = await classDocRef.get();
    if (!classDocSnap.exists() || classDocSnap.data()?.facultyId !== facultyId) {
        throw new HttpsError('permission-denied', 'You are not the faculty for this class.');
    }
    const classData = classDocSnap.data();

    const codeText = generateCode();
    const sessionId = db.collection('sessions').doc().id;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
    
    const tokenPayload = { sessionId, codeText, facultyId, scheduleId, exp: Math.floor(expiresAt.getTime() / 1000) };
    const sig = jwt.sign(tokenPayload, JWT_SECRET);

    await db.doc(`sessions/${sessionId}`).set({
        scheduleId,
        facultyId,
        facultyName: classData?.facultyName,
        subject: classData?.subject,
        courseCode: classData?.courseCode,
        department: classData?.department,
        year: classData?.year,
        section: classData?.section,
        status: 'active',
        mode: classData?.mode || 'qr+ultrasonic',
        codeText,
        sig,
        issuedAt: FieldValue.serverTimestamp(),
        expiresAt: expiresAt,
    });
    
    return { ok: true, sessionId };
});

exports.regenerateCode = onCall(async (request) => {
    const facultyId = await validateToken(request);
    const { sessionId } = request.data;
    if (!sessionId) throw new HttpsError('invalid-argument', 'Session ID is required.');
    if (!JWT_SECRET) throw new HttpsError('internal', 'Server is not configured for signing tokens.');

    const sessionRef = db.doc(`sessions/${sessionId}`);
    const sessionSnap = await sessionRef.get();
    if (!sessionSnap.exists() || sessionSnap.data()?.facultyId !== facultyId) {
        throw new HttpsError('permission-denied', 'You do not own this session.');
    }

    const codeText = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // New 10 minute expiry
    const tokenPayload = { sessionId, codeText, facultyId, scheduleId: sessionSnap.data()?.scheduleId, exp: Math.floor(expiresAt.getTime() / 1000) };
    const sig = jwt.sign(tokenPayload, JWT_SECRET);

    await sessionRef.update({ codeText, sig, expiresAt });
    return { ok: true };
});

exports.endSession = onCall(async (request) => {
    const facultyId = await validateToken(request);
    const { sessionId } = request.data;
    if (!sessionId) throw new HttpsError('invalid-argument', 'Session ID is required.');

    const sessionRef = db.doc(`sessions/${sessionId}`);
    const sessionSnap = await sessionRef.get();
    if (!sessionSnap.exists() || sessionSnap.data()?.facultyId !== facultyId) {
        throw new HttpsError('permission-denied', 'You do not own this session.');
    }
    await sessionRef.update({ status: 'ended' });
    return { ok: true };
});


exports.verifyAttendance = onCall(async (request) => {
    const studentId = await validateToken(request);
    const { qrJson, evidence } = request.data;
    if (!qrJson || !evidence || !evidence.deviceId) {
        throw new HttpsError('invalid-argument', 'Missing QR data or device evidence.');
    }
    if (!JWT_SECRET) {
        throw new HttpsError('internal', 'Server is not configured to verify tokens.');
    }

    const studentDoc = await db.doc(`users/${studentId}`).get();
    const studentProfile = studentDoc.data();

    // 1. Verify Token Signature
    let payload: jwt.JwtPayload | string;
    try {
        const qrData = JSON.parse(qrJson);
        payload = jwt.verify(qrData.sig, JWT_SECRET) as jwt.JwtPayload;
    } catch (e) {
        throw new HttpsError('unauthenticated', 'Invalid QR code signature.');
    }
    
    // 2. Basic Checks
    const { sessionId } = payload;
    if (!sessionId) throw new HttpsError('invalid-argument', 'Invalid token payload.');
    
    // 3. Verify Session Exists and is Active
    const sessionRef = db.doc(`sessions/${sessionId}`);
    const sessionSnap = await sessionRef.get();
    if (!sessionSnap.exists() || sessionSnap.data()?.status !== 'active') {
        throw new HttpsError('not-found', 'Session is not active or does not exist.');
    }
    const sessionData = sessionSnap.data();
    
    // 4. Proxy Detection (Simple Version)
    if (studentProfile?.deviceBound && studentProfile.lastDeviceId && studentProfile.lastDeviceId !== evidence.deviceId) {
         await db.collection('Proxy_Alerts').add({
            studentId,
            sessionId,
            reason: "Device ID Mismatch",
            level: 'Critical',
            status: 'pending',
            timestamp: FieldValue.serverTimestamp(),
            evidence,
            sessionInfo: { subject: sessionData?.subject, courseCode: sessionData?.courseCode }
        });
        throw new HttpsError('permission-denied', 'Device mismatch detected. Attendance rejected.');
    }

    // 5. Mark Attendance
    const attendanceRef = db.collection('attendance').doc(); // Changed to a root collection
    await attendanceRef.set({
        studentId: studentId,
        sessionId: sessionId,
        status: 'accepted',
        timestamp: FieldValue.serverTimestamp(),
        manual: false,
        evidence,
        facultyId: sessionData?.facultyId,
        facultyName: sessionData?.facultyName,
        subject: sessionData?.subject,
        courseCode: sessionData?.courseCode,
        department: sessionData?.department,
        year: sessionData?.year,
        section: sessionData?.section,
    });
    
    // 6. Update student's last device ID
    await db.doc(`users/${studentId}`).update({ lastDeviceId: evidence.deviceId });
    
    return { ok: true, message: "Attendance marked successfully!" };
});

exports.manualMark = onCall(async (request) => {
    const facultyId = await validateToken(request);
    const { classId, attendanceData, reason } = request.data;

    if (!classId || !attendanceData || !reason) {
        throw new HttpsError('invalid-argument', 'Class ID, attendance data, and reason are required.');
    }

    const classDocRef = db.doc(`timetable/${classId}`);
    const classDocSnap = await classDocRef.get();

    if (!classDocSnap.exists) {
        throw new HttpsError('not-found', 'Class schedule not found.');
    }

    const classData = classDocSnap.data();
    if (classData?.facultyId !== facultyId) {
        throw new HttpsError('permission-denied', 'You are not the assigned faculty for this class.');
    }
    
    const batch = db.batch();
    const now = FieldValue.serverTimestamp();

    const sessionRef = db.collection('sessions').doc();
    batch.set(sessionRef, {
        scheduleId: classId,
        facultyId: facultyId,
        facultyName: classData.facultyName,
        subject: classData.subject,
        courseCode: classData.courseCode,
        status: 'ended',
        mode: 'manual',
        reason: reason,
        issuedAt: now,
        expiresAt: now,
        department: classData.department,
        year: classData.year,
        section: classData.section,
    });
    
    for (const record of attendanceData) {
        const attendanceRef = db.collection('attendance').doc();
        batch.set(attendanceRef, {
            sessionId: sessionRef.id,
            studentId: record.studentId,
            status: record.status,
            timestamp: now,
            manual: true,
            markedBy: facultyId,
            facultyId: facultyId,
            facultyName: classData.facultyName,
            subject: classData.subject,
            courseCode: classData.courseCode,
            department: classData.department,
            year: classData.year,
            section: classData.section,
        });
    }

    const auditLogRef = db.collection('audit_logs').doc();
    batch.set(auditLogRef, {
        action: 'attendance.manual_mark',
        actorId: facultyId,
        targetType: 'session',
        targetId: sessionRef.id,
        meta: { classId: classId, reason: reason, studentCount: attendanceData.length, },
        createdAt: now,
    });
    
    await batch.commit();
    return { ok: true, sessionId: sessionRef.id };
});

// =======================================================
//  Timetable Management
// =======================================================

function isOverlap(class1: any, class2: any) {
    const toMinutes = (time: string) => {
        if (!time || !time.includes(':')) return 0;
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    };
    const start1 = toMinutes(class1.startTime);
    const end1 = toMinutes(class1.endTime);
    const start2 = toMinutes(class2.startTime);
    const end2 = toMinutes(class2.endTime);
    return start1 < end2 && start2 < end1;
}

exports.onTimetableChange = functions.firestore.document('/timetable/{classId}')
    .onWrite(async (change, context) => {
        const classId = context.params.classId;
        const newData = change.after.exists ? change.after.data() : null;
        
        // Resolve all existing clashes involving this classId
        const clashQuery1 = db.collection('clashes').where('classId1', '==', classId).where('resolved', '==', false);
        const clashQuery2 = db.collection('clashes').where('classId2', '==', classId).where('resolved', '==', false);
        const [snap1, snap2] = await Promise.all([clashQuery1.get(), clashQuery2.get()]);
        const existingClashBatch = db.batch();
        snap1.docs.forEach(doc => existingClashBatch.update(doc.ref, { resolved: true }));
        snap2.docs.forEach(doc => existingClashBatch.update(doc.ref, { resolved: true }));
        await existingClashBatch.commit();
        
        // If the class was deleted or archived, we're done.
        if (!newData || newData.archived === true) {
            return;
        }

        // Now check for new clashes
        const existingClassesSnap = await db.collection('timetable')
            .where('dayOfWeek', '==', newData.dayOfWeek)
            .where('department', '==', newData.department)
            .where('archived', '!=', true)
            .get();
        
        const batch = db.batch();
        const detectedClashes = new Map<string, boolean>();

        for (const doc of existingClassesSnap.docs) {
            if (doc.id === classId) continue;
            const existingClass = doc.data();
            
            if (isOverlap(newData, existingClass)) {
                // Faculty clash
                if (newData.facultyId === existingClass.facultyId) {
                    const clashKey = ['Faculty', newData.facultyId, newData.dayOfWeek].sort().join('-');
                    if (!detectedClashes.has(clashKey)) {
                        const clashRef = db.collection('clashes').doc();
                        batch.set(clashRef, {
                            type: 'Faculty',
                            message: `${newData.facultyName} is double-booked.`,
                            classId1: classId,
                            classId2: doc.id,
                            department: newData.department,
                            resolved: false,
                            detectedAt: FieldValue.serverTimestamp()
                        });
                        detectedClashes.set(clashKey, true);
                    }
                }
                // Room clash
                if (newData.roomId === existingClass.roomId) {
                     const clashKey = ['Room', newData.roomId, newData.dayOfWeek].sort().join('-');
                     if (!detectedClashes.has(clashKey)) {
                        const clashRef = db.collection('clashes').doc();
                        batch.set(clashRef, {
                            type: 'Room',
                            message: `Room ${newData.roomCode} is double-booked.`,
                            classId1: classId,
                            classId2: doc.id,
                            department: newData.department,
                            resolved: false,
                            detectedAt: FieldValue.serverTimestamp()
                        });
                        detectedClashes.set(clashKey, true);
                    }
                }
                // Section clash
                 if (newData.year === existingClass.year && newData.section === existingClass.section) {
                     const clashKey = ['Section', newData.year, newData.section, newData.dayOfWeek].sort().join('-');
                     if (!detectedClashes.has(clashKey)) {
                        const clashRef = db.collection('clashes').doc();
                        batch.set(clashRef, {
                            type: 'Section',
                            message: `Section ${newData.section} (${newData.year} Year) has two classes scheduled.`,
                            classId1: classId,
                            classId2: doc.id,
                            department: newData.department,
                            resolved: false,
                            detectedAt: FieldValue.serverTimestamp()
                        });
                         detectedClashes.set(clashKey, true);
                    }
                }
            }
        }

        if (detectedClashes.size > 0) {
            await batch.commit();
        }
    });

// =======================================================
//  Chat Management
// =======================================================

exports.onNewChatMessage = functions.firestore
    .document('/rooms/{roomId}/messages/{messageId}')
    .onCreate(async (snap, context) => {
        const { roomId } = context.params;
        const messageData = snap.data();

        if (!messageData) return;

        const roomRef = db.doc(`rooms/${roomId}`);
        
        return roomRef.update({
            lastMessage: messageData.text,
            lastMessageAt: messageData.createdAt || FieldValue.serverTimestamp(),
        });
    });
