'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// This page is deprecated and now redirects to the main audit log.
// The diagnostics page provides more specific, actionable logs.
export default function LogsRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/principal/audit-log');
    }, [router]);
    return null;
}
