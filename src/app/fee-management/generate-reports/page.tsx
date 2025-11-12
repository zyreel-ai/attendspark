import DashboardLayout from '@/components/DashboardLayout';

export default function GenerateReportsPage() {
  return (
    <DashboardLayout title="Generate Reports" showBackButton>
      <p className="text-muted-foreground">Create and export fee collection and pending payment reports.</p>
       {/* Placeholder for report generation UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Report generation interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
