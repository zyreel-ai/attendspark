
'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { cn } from '@/lib/utils';

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <LoadingSpinner />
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

function StatusPageContent() {
  const router = useRouter();
  const [status, setStatus] = useState<{ status: 'success' | 'failure' | 'processing'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const attendanceStatusData = localStorage.getItem('attendanceStatus');
    const paymentStatusData = localStorage.getItem('paymentStatusRedirect');
    
    let statusDataString = attendanceStatusData || paymentStatusData;

    if (statusDataString) {
      try {
        const parsedData = JSON.parse(statusDataString);

        if (attendanceStatusData) {
            setStatus({
                status: parsedData.success ? 'success' : 'failure',
                message: parsedData.message
            });
            localStorage.removeItem('attendanceStatus');
        } else if (paymentStatusData) {
            setStatus({
                status: parsedData.status,
                message: parsedData.message
            });
            if (parsedData.status !== 'processing') {
                localStorage.removeItem('paymentStatusRedirect');
            }
        }
      } catch (e) {
        router.push('/student/dashboard');
      }
    } else {
      router.push('/student/dashboard');
    }
    setIsLoading(false);

    // This block handles the polling for payment status updates.
    if (paymentStatusData && JSON.parse(paymentStatusData).status === 'processing') {
        const interval = setInterval(() => {
            const updatedStatusJSON = localStorage.getItem('paymentStatusRedirect');
            if (updatedStatusJSON) {
                try {
                    const updatedStatus = JSON.parse(updatedStatusJSON);
                    if(updatedStatus.status !== 'processing') {
                        setStatus(updatedStatus);
                        localStorage.removeItem('paymentStatusRedirect');
                        clearInterval(interval);
                    }
                } catch {} // Ignore parsing errors on intermediate states
            }
        }, 2000); // Poll every 2 seconds

        // Timeout to prevent indefinite polling
        const timeout = setTimeout(() => {
            clearInterval(interval);
            if (localStorage.getItem('paymentStatusRedirect')) {
                setStatus({ status: 'failure', message: 'Verification is taking longer than expected. Please check your payments page shortly.' });
                 localStorage.removeItem('paymentStatusRedirect');
            }
        }, 30000); // 30 second timeout
        
        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }
  }, [router]);

  if (isLoading || !status) {
    return <PageLoadingSkeleton />;
  }
  
  const renderContent = () => {
    switch(status.status) {
        case 'success':
            return <WaveAnimation />;
        case 'failure':
            return <XCircle className="h-24 w-24 text-red-500" />;
        case 'processing':
            return <Loader2 className="h-24 w-24 animate-spin text-primary" />;
    }
  }
  
  const statusColor = status.status === 'success' ? 'text-green-600' : status.status === 'failure' ? 'text-red-600' : 'text-primary';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background/80 p-4 animate-fadeIn">
      <Card className="w-full max-w-md text-center animate-slideUpAndFade">
        <CardHeader>
          <CardTitle>{status.status === 'processing' ? 'Payment Processing' : (status.status === 'success' ? 'Status' : 'Transaction Status')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          {renderContent()}
          <p className={cn("text-lg font-medium", statusColor)}>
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

export default function AttendanceStatusPage() {
    return (
        <Suspense fallback={<PageLoadingSkeleton />}>
            <StatusPageContent />
        </Suspense>
    )
}
