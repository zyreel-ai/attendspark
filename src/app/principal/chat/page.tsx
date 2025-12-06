'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Redirect to the main chat layout
export default function PrincipalChatRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/chat');
    }, [router]);
    return null;
}
