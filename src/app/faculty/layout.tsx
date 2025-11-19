import AuthGuard from "@/components/auth/AuthGuard";

export default function FacultyLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      {children}
    </AuthGuard>
  );
}
