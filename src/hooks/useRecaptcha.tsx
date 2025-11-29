
'use client';
import { useEffect, useState } from 'react';
import { RecaptchaVerifier } from 'firebase/auth';
import { useAuth } from '@/firebase';

export function useRecaptcha(elementId: string) {
    const [verifier, setVerifier] = useState<RecaptchaVerifier | null>(null);
    const auth = useAuth();

    useEffect(() => {
        if (!auth) return;

        const recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
            'size': 'normal',
            'callback': () => {
                // reCAPTCHA solved, allow user to press button
            },
            'expired-callback': () => {
                // Response expired. Ask user to solve reCAPTCHA again.
            }
        });

        recaptchaVerifier.render();

        setVerifier(recaptchaVerifier);

        return () => {
            recaptchaVerifier.clear();
        };
    }, [auth, elementId]);

    return verifier;
}
