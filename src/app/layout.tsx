import type { Metadata, Viewport } from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/sonner';
import { StudentOnboardingProvider } from '@/context/StudentOnboardingContext';
import { FacultyOnboardingProvider } from '@/context/FacultyOnboardingContext';
import { AdminOnboardingProvider } from '@/context/AdminOnboardingContext';
import RecaptchaContainer from '@/components/RecaptchaContainer';

export const metadata: Metadata = {
  title: 'AttendSpark',
  description: 'Effortless Attendance Tracking',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full">
        <FirebaseClientProvider>
          <StudentOnboardingProvider>
            <FacultyOnboardingProvider>
              <AdminOnboardingProvider>
                <RecaptchaContainer />
                {children}
              </AdminOnboardingProvider>
            </FacultyOnboardingProvider>
          </StudentOnboardingProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
