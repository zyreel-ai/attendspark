'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center animate-fadeIn">
        <CardHeader>
            <div className="mx-auto bg-destructive/10 p-3 rounded-full">
                <TriangleAlert className="h-10 w-10 text-destructive" />
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <CardTitle className="text-2xl">404 - Page Not Found</CardTitle>
          <CardDescription>
            Sorry, the page you are looking for does not exist or has been moved.
          </CardDescription>
          <div className="pt-2">
            <Link href="/" passHref>
              <Button>Go Back to Dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
