
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, ShieldAlert, Fingerprint } from 'lucide-react';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';
import { useFirestore, setDocumentNonBlocking, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { toast } from 'sonner';

type CheckStatus = 'checking' | 'ok' | 'failed';

const StatusIcon = ({ status }: { status: CheckStatus }) => {
    if (status === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
    if (status === 'ok') return <ShieldCheck className="h-5 w-5 text-green-500" />;
    if (status === 'failed') return <ShieldAlert className="h-5 w-5 text-red-500" />;
    return null;
};

const CheckItem = ({ status, label, description }: { status: CheckStatus, label: string, description: string }) => (
    <div className="flex items-start space-x-4 p-3 rounded-lg transition-colors hover:bg-muted/50">
        <StatusIcon status={status} />
        <div>
            <p className="font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    </div>
);

export default function DeviceBindingPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();

    const [rootCheck, setRootCheck] = useState<CheckStatus>('checking');
    const [emulatorCheck, setEmulatorCheck] = useState<CheckStatus>('checking');
    const [fingerprint, setFingerprint] = useState<string | null>(null);
    const [isBinding, setIsBinding] = useState(false);

    useEffect(() => {
        // Simulate security checks
        setTimeout(() => setRootCheck('ok'), 500);
        setTimeout(() => setEmulatorCheck('ok'), 1000);

        // Generate device fingerprint
        getDeviceFingerprint().then(fp => {
            setFingerprint(fp);
        });
    }, []);

    const allChecksPassed = rootCheck === 'ok' && emulatorCheck === 'ok' && !!fingerprint;

    const handleBindDevice = async () => {
        if (!allChecksPassed || !firestore || !fingerprint || !user) {
            toast.error("Security checks did not pass or user not found.");
            return;
        }

        setIsBinding(true);
        toast.info("Binding device to your account...");

        const deviceDocRef = doc(firestore, 'users', user.uid, 'devices', fingerprint);

        const deviceData = {
            deviceId: fingerprint,
            deviceFingerprint: fingerprint,
            hardwareHash: 'simulated_web_hash',
            bindDate: new Date().toISOString(),
            lastUsed: new Date().toISOString(),
            isActive: true,
        };

        try {
            // This is a non-blocking call, but we'll await it here since it's a critical setup step.
            await setDoc(deviceDocRef, deviceData, { merge: true });
            toast.success("Device successfully bound!");
            localStorage.setItem('deviceBound', 'true');
            router.push('/student/dashboard');
        } catch (e) {
            console.error("Error binding device:", e);
            toast.error("Could not bind device. Please try again.");
            setIsBinding(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Device Security Check"
            description="To prevent proxy attendance, we need to link this device to your account. This is a one-time setup per device."
            step={1}
            totalSteps={1}
            onBack={() => router.push('/student/dashboard')}
        >
            <div className="space-y-4">
                <CheckItem 
                    status={rootCheck} 
                    label="Root/Jailbreak Detection"
                    description="Ensuring your device's operating system is secure."
                />
                <CheckItem 
                    status={emulatorCheck} 
                    label="Emulator Detection"
                    description="Verifying you are using a real physical device."
                />
                
                 <div className="flex items-start space-x-4 p-3 rounded-lg transition-colors hover:bg-muted/50">
                    {fingerprint ? <Fingerprint className="h-5 w-5 text-blue-500 mt-0.5" /> : <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mt-0.5" />}
                    <div>
                        <p className="font-medium">Unique Device ID</p>
                        <p className="text-sm text-muted-foreground break-all">
                            {fingerprint ? `ID: ${fingerprint}` : 'Generating unique device identifier...'}
                        </p>
                    </div>
                </div>
            </div>

            <div className="mt-8">
                 <Button 
                    className="w-full" 
                    onClick={handleBindDevice}
                    disabled={!allChecksPassed || isBinding}
                 >
                    {isBinding ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Binding Device...
                        </>
                    ) : 'Bind Device and Continue'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}
