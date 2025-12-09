
'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import LoadingSpinner from '@/components/LoadingSpinner';

interface UserProfile {
    designation?: string;
    role?: string;
}

export default function ClassInchargeLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  if (isUserLoading || isProfileLoading) {
      return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>
  }
  
  const designation = userProfile?.designation || 'Class Incharge';
  const role = userProfile?.role || 'faculty';

  return (
    <DashboardLayout userDesignation={designation} userRole={role}>
      {children}
    </DashboardLayout>
  );
}
