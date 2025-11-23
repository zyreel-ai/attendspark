
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useUser, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { toast } from 'sonner';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export default function StudentOnboardingPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();
    const [isBinding, setIsBinding] = useState(false);

    const handleBindDevice = async () => {
        if (!user || !firestore) {
            toast.error("User or database service not available.");
            return;
        }

        setIsBinding(true);
        toast.info("Securing your device...");

        try {
            const userDocRef = doc(firestore, 'users', user.uid);
            // This is a non-blocking update. The AuthGuard will react to the data change.
            updateDocumentNonBlocking(userDocRef, { deviceBound: true });
            
            // We can also set a local flag to give instant UI feedback if needed,
            // but the redirection is now fully handled by AuthGuard.
            localStorage.setItem('deviceBound', 'true');

            toast.success("Device successfully bound! Redirecting...");
            // NO router.push() here. Let the AuthGuard handle the redirect
            // reactively when it sees the 'deviceBound' flag is true.

        } catch (error) {
            console.error("Failed to bind device:", error);
            toast.error("Device binding failed. Please try again.");
            setIsBinding(false);
        }
    };

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md text-center">
                <CardHeader>
                    <div className="mx-auto bg-primary/10 text-primary p-3 rounded-full w-fit mb-4">
                        <ShieldCheck className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-2xl pt-2">Secure Your Account</CardTitle>
                    <CardDescription>One last step! To ensure the integrity of attendance, you must bind your account to this device.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        This helps prevent proxy attendance and ensures that only you can mark your attendance from this device. You will be able to manage your bound devices later.
                    </p>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <Button onClick={handleBindDevice} className="w-full" disabled={isBinding}>
                        {isBinding ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Securing...</>
                        ) : (
                            'Secure and Bind My Device'
                        )}
                    </Button>
                </CardFooter>
            </Card>
        </main>
    )
}
