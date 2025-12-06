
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

// Initialize Firebase Admin SDK
initializeApp();
const db = getFirestore();
const auth = getAuth();

// Initialize Razorpay
// IMPORTANT: Set these in your Firebase environment
// firebase functions:config:set razorpay.key_id="YOUR_KEY_ID"
// firebase functions:config:set razorpay.key_secret="YOUR_KEY_SECRET"
const razorpay = new Razorpay({
    key_id: functions.config().razorpay?.key_id,
    key_secret: functions.config().razorpay?.key_secret,
});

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
        name: displayName,
        email: email,
        role: role,
        department: department || null,
        createdAt: FieldValue.serverTimestamp(),
        id: userRecord.uid,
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

/**
 * Creates a Razorpay order for a given invoice.
 */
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

/**
 * Verifies a payment signature after client-side completion.
 */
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


/**
 * Handles Razorpay webhook events to update payment status securely.
 */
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

/**
 * Handles submission of a fee adjustment request from a student.
 */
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

/**
 * Creates a manual attendance session and marks students.
 */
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
        department: classData.department, // Denormalize department
    });
    
    for (const record of attendanceData) {
        const attendanceRef = sessionRef.collection('attendance').doc(record.studentId);
        batch.set(attendanceRef, {
            studentId: record.studentId,
            status: record.status,
            timestamp: now,
            manual: true,
            markedBy: facultyId,
            // Denormalized data
            facultyId: facultyId,
            facultyName: classData.facultyName,
            subject: classData.subject,
            courseCode: classData.courseCode,
            department: classData.department,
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
        
        const clashQuery1 = db.collection('clashes').where('classId1', '==', classId).where('resolved', '==', false);
        const clashQuery2 = db.collection('clashes').where('classId2', '==', classId).where('resolved', '==', false);
        const [snap1, snap2] = await Promise.all([clashQuery1.get(), clashQuery2.get()]);
        const existingClashBatch = db.batch();
        snap1.docs.forEach(doc => existingClashBatch.update(doc.ref, { resolved: true }));
        snap2.docs.forEach(doc => existingClashBatch.update(doc.ref, { resolved: true }));
        await existingClashBatch.commit();
        
        if (!newData || newData.archived === true) {
            return;
        }

        const existingClassesSnap = await db.collection('timetable')
            .where('dayOfWeek', '==', newData.dayOfWeek)
            .where('department', '==', newData.department)
            .where('archived', '!=', true)
            .get();
        
        const batch = db.batch();
        const detectedClashes = new Map();

        for (const doc of existingClassesSnap.docs) {
            if (doc.id === classId) continue;
            const existingClass = doc.data();
            
            if (isOverlap(newData, existingClass)) {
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
