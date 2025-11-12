import DashboardLayout from '@/components/DashboardLayout';

export default function ScanQrPage() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">Scan QR Code</h2>
      <p className="text-muted-foreground">Use your device's camera to scan the attendance code.</p>
       {/* Placeholder for QR scanner UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>QR code scanner interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
