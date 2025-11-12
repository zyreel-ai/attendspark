'use client';

import { Suspense } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';

const statusConfig = {
  success: {
    icon: CheckCircle2,
    title: 'Attendance Marked!',
    message: 'Your attendance has been successfully recorded for this session.',
    color: 'text-green-500',
  },
  expired: {
    icon: Clock,
    title: 'QR Code Expired',
    message: 'The QR code you scanned has expired. Please ask your faculty for a new one.',
    color: 'text-yellow-500',
  },
  geofence_failed: {
    icon: AlertTriangle,
    title: 'Geofence Check Failed',
    message: 'You must be inside the classroom to mark attendance. Please move into the designated area and try again.',
    color: 'text-orange-500',
  },
  error: {
    icon: XCircle,
    title: 'Scan Failed',
    message: 'An unknown error occurred. Please try scanning the QR code again.',
    color: 'text-destructive',
  },
};

function StatusComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const result = searchParams.get('result') as keyof typeof statusConfig | null;

  const currentStatus = result && statusConfig[result] ? statusConfig[result] : statusConfig.error;
  const Icon = currentStatus.icon;

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="items-center text-center">
        <Icon className={`w-16 h-16 mb-4 ${currentStatus.color}`} />
        <CardTitle>{currentStatus.title}</CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-6">
        <p className="text-muted-foreground">{currentStatus.message}</p>
        <div className="flex gap-4 justify-center">
          {result !== 'success' && (
            <Button onClick={() => router.push('/student/scan-qr')} variant="outline">
              Try Scanning Again
            </Button>
          )}
          <Button onClick={() => router.push('/student/dashboard')}>
            Go to Dashboard
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AttendanceStatusPage() {
  return (
    <DashboardLayout title="Attendance Status" allowedRoles={['student']} showBackButton>
       <Suspense fallback={<p>Loading status...</p>}>
         <StatusComponent />
       </Suspense>
    </DashboardLayout>
  );
}
