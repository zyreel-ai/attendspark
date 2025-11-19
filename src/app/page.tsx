'use client';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

export default function RootPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const userDocRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const isAuthLoading = isUserLoading || (user && isProfileLoading);
    if (isAuthLoading) return;

    if (!user) {
      router.replace('/login');
    } else {
      if (userProfile?.role) {
        router.replace(`/${userProfile.role}/dashboard`);
      } else {
        router.replace('/onboarding/role');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
