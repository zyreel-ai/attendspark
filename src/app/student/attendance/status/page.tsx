'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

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

const WaveAnimation = () => (
    <div className="relative w-32 h-32 flex items-center justify-center">
        {Array.from({ length: 3 }).map((_, i) => (
            <div
                key={i}
                className="absolute border-2 border-green-500 rounded-full animate-ping"
                style={{
                    width: `${(i + 1) * 40}px`,
                    height: `${(i + 1) * 40}px`,
                    animationDelay: `${i * 0.3}s`,
                    opacity: 1 - i * 0.3,
                }}
            />
        ))}
        <CheckCircle2 className="h-20 w-20 text-green-500 z-10" />
    </div>
);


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
        router.push('/student/dashboard');
      }
    } else {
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
            <WaveAnimation />
          ) : (
            <XCircle className="h-24 w-24 text-red-500" />
          )}
          <p className={cn(
            "text-lg font-medium",
            status.success ? 'text-green-600' : 'text-red-600'
          )}>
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

    