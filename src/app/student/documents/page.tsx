import DashboardLayout from '@/components/DashboardLayout';

export default function StudentDocumentsPage() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">SparkLocker - My Documents</h2>
      <p className="text-muted-foreground">
        Securely store and manage your academic documents.
      </p>
      {/* Placeholder for documents UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your document locker interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
