'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BookOpen, Loader2 } from 'lucide-react';
import Logo from '@/components/logo';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { useAuthUser } from '@/firebase/provider';

export default function WelcomePage() {
  const auth = useAuth();
  const { user, isUserLoading } = useAuthUser();
  const router = useRouter();

  useEffect(() => {
    // If there's no user and we're not in the middle of loading one, sign in anonymously.
    if (!user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  // If user is logged in (not anonymous), redirect to dashboard
  useEffect(() => {
    if (user && !user.isAnonymous && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || (user && !user.isAnonymous)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="absolute top-8 left-8">
        <Logo />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative mb-8 flex space-x-4">
          <BookOpen className="h-16 w-16 -rotate-12 transform text-primary/70" />
          <BookOpen className="h-16 w-16 translate-y-2 transform text-accent/70" />
          <BookOpen className="h-16 w-16 rotate-12 transform text-secondary-foreground/30" />
        </div>
        <h1 className="text-5xl font-bold font-headline tracking-tight text-foreground md:text-6xl">
          Welcome to NoteShare
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground md:text-xl">
          Upload, Search & Share Notes Instantly
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <Button asChild size="lg" className="font-bold">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="font-bold">
            <Link href="/register">Register</Link>
          </Button>
        </div>
      </main>
      <footer className="text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} NoteShare. All rights reserved.
      </footer>
    </div>
  );
}
