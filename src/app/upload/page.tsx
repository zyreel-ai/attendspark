import DashboardLayout from "@/components/layout/dashboard-layout";
import UploadForm from "@/components/upload-form";

export default function UploadPage() {
  return (
    <DashboardLayout>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Upload Notes</h1>
      </div>
      <div className="flex-1 rounded-lg">
        <UploadForm />
      </div>
    </DashboardLayout>
  );
}

    