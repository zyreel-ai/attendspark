'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';

function CodeVerificationPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const firestore = useFirestore();
    const code = searchParams.get('code');

    useEffect(() => {
        if (!firestore) return;

        if (!code) {
             toast.error('No code provided.');
             router.push('/student/attendance?tab=code');
             return;
        }

        async function verifyCode() {
            if (code.length !== 6) {
                toast.error('Invalid code format.');
                router.push('/student/attendance?tab=code');
                return;
            }

            const sessionsRef = collection(firestore, 'classSessions');
            // Query only by uniqueCode first to avoid needing a composite index
            const q = query(
                sessionsRef,
                where('uniqueCode', '==', code),
                limit(1)
            );

            try {
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    toast.error('Invalid or expired code. Please try again.');
                    router.push('/student/attendance?tab=code');
                    return;
                } 
                
                const sessionDoc = querySnapshot.docs[0];
                const sessionData = sessionDoc.data();

                // Now, check for expiry on the client
                const now = new Date();
                const expiry = new Date(sessionData.expiryTimestamp);

                if (now > expiry) {
                    toast.error('This attendance code has expired.');
                    router.push('/student/attendance?tab=code');
                } else {
                    localStorage.setItem('qrData', JSON.stringify(sessionData));
                    // For code entry, we provide a placeholder audio token to flag it as a manual entry
                    localStorage.setItem('audioToken', `manual_code_entry_${sessionData.sessionId}`);
                    router.push('/student/attendance/confirm');
                }

            } catch (error) {
                console.error('Error verifying code:', error);
                toast.error('An error occurred. Please try again.');
                router.push('/student/attendance?tab=code');
            }
        }

        verifyCode();

    }, [code, firestore, router]);


    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Verifying your code...</p>
        </div>
    );
}

export default function CodeVerificationSuspenseWrapper() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <CodeVerificationPage />
        </Suspense>
    )
}

    