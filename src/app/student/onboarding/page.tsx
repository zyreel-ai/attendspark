
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, ShieldAlert, Smartphone, Fingerprint } from 'lucide-react';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { toast } from 'sonner';

type CheckStatus = 'checking' | 'ok' | 'failed';

const mockUser = {
  uid: 'mock_student_id',
};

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
        if (!allChecksPassed || !firestore || !fingerprint) return;

        setIsBinding(true);
        toast.info("Binding device to your account...");

        const deviceDocRef = doc(firestore, 'students', mockUser.uid, 'devices', fingerprint);

        const deviceData = {
            deviceId: fingerprint,
            deviceFingerprint: fingerprint, // For more detailed fingerprinting later
            hardwareHash: 'simulated_hardware_hash', // In a native app, this would be a real hash
            bindDate: new Date().toISOString(),
            lastUsed: new Date().toISOString(),
            isActive: true,
        };

        try {
            await setDocumentNonBlocking(deviceDocRef, deviceData);
            toast.success("Device successfully bound!");
            // In a real app, you might set a flag in the user's profile
            // For now, we just redirect.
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
            description="We need to verify your device to prevent proxy attendance. This is a one-time setup."
            step={1}
            totalSteps={1}
            onBack={() => router.push('/student/dashboard')}
        >
            <div className="space-y-4">
                <CheckItem 
                    status={rootCheck} 
                    label="Root/Jailbreak Detection"
                    description="Ensuring your device's OS is secure."
                />
                <CheckItem 
                    status={emulatorCheck} 
                    label="Emulator Detection"
                    description="Verifying you are using a real physical device."
                />
                
                 <div className="flex items-start space-x-4 p-3">
                    {fingerprint ? <Fingerprint className="h-5 w-5 text-blue-500" /> : <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
                    <div>
                        <p className="font-medium">Device Fingerprint</p>
                        <p className="text-sm text-muted-foreground break-all">
                            {fingerprint ? `ID: ${fingerprint}` : 'Generating unique device ID...'}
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
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Binding...
                        </>
                    ) : 'Bind Device and Continue'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}
