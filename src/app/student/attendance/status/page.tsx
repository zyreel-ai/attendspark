'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full animate-spin" />
                <p>Loading Status...</p>
            </div>
        </div>
    );
}

export default function AttendanceStatusPage() {
  const router = useRouter();
  const [status, setStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const statusData = localStorage.getItem('attendanceStatus');
    if (statusData) {
      try {
        setStatus(JSON.parse(statusData));
        localStorage.removeItem('attendanceStatus'); // Clean up after reading
      } catch (e) {
        // If data is malformed, redirect
        router.push('/student/dashboard');
      }
    } else {
      // If no status is found in local storage, redirect
      router.push('/student/dashboard');
    }
    setIsLoading(false);
  }, [router]);

  if (isLoading || !status) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background/80 p-4 animate-fadeIn">
      <Card className="w-full max-w-md text-center shadow-xl">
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
