
'use client';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import AttendanceProcessor from './attendance-processor';

export default function AttendanceSetupPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <AttendanceProcessor />
        </Suspense>
    )
}
