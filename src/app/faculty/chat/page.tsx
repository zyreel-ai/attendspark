'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Redirect to the main chat layout
export default function FacultyChatRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/chat');
    }, [router]);
    return null;
}
