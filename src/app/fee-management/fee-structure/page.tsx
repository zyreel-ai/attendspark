import DashboardLayout from '@/components/DashboardLayout';

export default function FeeStructurePage() {
  return (
    <DashboardLayout allowedRoles={['fee-management']}>
      <h2 className="text-2xl font-semibold">Manage Fee Structure</h2>
      <p className="text-muted-foreground">Define and edit fee structures for different courses and semesters.</p>
       {/* Placeholder for fee structure UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Fee structure management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
