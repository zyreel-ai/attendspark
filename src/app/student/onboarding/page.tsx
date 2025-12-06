
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Smartphone, ShieldCheck } from 'lucide-react';

export default function StudentOnboardingPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    useEffect(() => {
        if (isUserLoading || !user || !firestore) {
            return;
        }

        const bindDevice = async () => {
            try {
                toast.info("Securing your device...", {
                    description: "Please wait while we register this device to your account."
                });

                const deviceId = await getDeviceFingerprint();
                const userDocRef = doc(firestore, 'users', user.uid);
                const deviceDocRef = doc(firestore, `users/${user.uid}/devices`, deviceId);

                // This action is now done in the cloud function, but we can optimistically update the UI
                await updateDocumentNonBlocking(userDocRef, { deviceBound: true });
                await updateDocumentNonBlocking(deviceDocRef, { 
                    boundOn: new Date().toISOString(),
                    lastUsed: new Date().toISOString(),
                    userAgent: navigator.userAgent 
                });

                toast.success("Device Secured!", {
                    description: "You will be redirected to your dashboard."
                });

                // Give toast a moment to be seen
                setTimeout(() => {
                    router.replace('/student/dashboard');
                }, 1500);

            } catch (error) {
                console.error("Device binding failed:", error);
                toast.error("Device binding failed", {
                    description: "Please try refreshing the page. If the issue persists, contact support."
                });
            }
        };

        bindDevice();

    }, [user, isUserLoading, firestore, router]);

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 animate-fadeIn">
            <Card className="w-full max-w-sm text-center animate-slideUpAndFade">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="relative">
                            <Smartphone className="h-16 w-16 text-primary" />
                             <ShieldCheck className="absolute -bottom-2 -right-2 h-8 w-8 text-green-500 bg-background rounded-full p-1" />
                        </div>
                    </div>
                    <CardTitle>Securing Your Device</CardTitle>
                    <CardDescription>To prevent proxy attendance, we are binding this device to your account. This is a one-time setup.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center gap-4 py-4">
                        <LoadingSpinner />
                        <p className="text-sm text-muted-foreground">Please do not close this window...</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
