'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function AttendanceStatusPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    // Check local storage first (for redirects from confirm page)
    const statusData = localStorage.getItem('attendanceStatus');
    if (statusData) {
      setStatus(JSON.parse(statusData));
      localStorage.removeItem('attendanceStatus'); // Clean up
      return;
    }

    // Check URL params as a fallback
    const successParam = searchParams.get('success');
    const messageParam = searchParams.get('message');
    if (successParam && messageParam) {
        setStatus({
            success: successParam === 'true',
            message: messageParam
        });
    } else {
        // If no status is found, redirect to dashboard
        router.push('/student/dashboard');
    }
  }, [router, searchParams]);

  if (!status) {
    return <div className="flex min-h-screen items-center justify-center"><p>Loading status...</p></div>;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="text-2xl">Attendance Status</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          {status.success ? (
            <CheckCircle2 className="h-24 w-24 text-green-500" />
          ) : (
            <XCircle className="h-24 w-24 text-red-500" />
          )}
          <p className={`text-lg font-medium ${status.success ? 'text-green-600' : 'text-red-600'}`}>
            {status.message}
          </p>
          <Link href="/student/dashboard" passHref>
            <Button>Go to Dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
