'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// This page is a redirect handler. It ensures that any user trying to access this specific path
// is correctly forwarded to the unified chat interface.
export default function PrincipalChatRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/chat');
    }, [router]);
    return null;
}
