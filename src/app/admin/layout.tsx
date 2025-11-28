
import AuthGuard from "@/components/auth/AuthGuard";
import AdminLayoutContent from "./AdminLayoutContent";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
      <AuthGuard>
        <AdminLayoutContent>
          {children}
        </AdminLayoutContent>
      </AuthGuard>
  );
}
