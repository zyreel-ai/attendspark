
'use client';
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2, ShieldCheck, ShieldAlert, Shield, Camera, Mic, Smartphone, Folder, LocateFixed, ScreenShare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type CheckStatus = 'checking' | 'passed' | 'failed' | 'off';

const StatusIcon = ({ status }: { status: CheckStatus }) => {
    if (status === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
    if (status === 'passed') return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (status === 'failed') return <ShieldAlert className="h-5 w-5 text-red-500" />;
    if (status === 'off') return <XCircle className="h-5 w-5 text-muted-foreground" />;
    return <div className="h-5 w-5" />; // Placeholder
};

const CheckItem = ({ icon, status, label, description }: { icon: React.ReactNode, status: CheckStatus, label: string, description: string }) => (
    <div className="flex items-center justify-between p-3 rounded-lg border transition-colors hover:bg-muted/50">
        <div className="flex items-center gap-3">
            {icon}
            <div>
                <p className="font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
            </div>
        </div>
        <StatusIcon status={status} />
    </div>
);

export default function SecurityPage() {
    // Permission states
    const [cameraStatus, setCameraStatus] = useState<CheckStatus>('checking');
    const [micStatus, setMicStatus] = useState<CheckStatus>('checking');
    const [locationStatus, setLocationStatus] = useState<CheckStatus>('off');
    const [screenRecStatus, setScreenRecStatus] = useState<CheckStatus>('checking');

    // Anti-Tamper states
    const [rootStatus, setRootStatus] = useState<CheckStatus>('checking');
    const [emulatorStatus, setEmulatorStatus] = useState<CheckStatus>('checking');
    const [debugStatus, setDebugStatus] = useState<CheckStatus>('checking');

    // App Integrity states
    const [signatureStatus, setSignatureStatus] = useState<CheckStatus>('checking');
    const [hashStatus, setHashStatus] = useState<CheckStatus>('checking');

    const runAllChecks = useCallback(() => {
        // Reset all to checking
        const allSetters = [setCameraStatus, setMicStatus, setScreenRecStatus, setRootStatus, setEmulatorStatus, setDebugStatus, setSignatureStatus, setHashStatus];
        allSetters.forEach(setter => setter('checking'));

        toast.info("Running all security checks...");

        // Simulate checks with staggered delays
        setTimeout(() => setCameraStatus('passed'), 500);
        setTimeout(() => setMicStatus('passed'), 700);
        setTimeout(() => setScreenRecStatus('passed'), 900);
        
        setTimeout(() => setRootStatus('passed'), 600);
        setTimeout(() => setEmulatorStatus('passed'), 800);
        // Simulate one failure for demonstration
        setTimeout(() => {
            const isFailed = Math.random() > 0.8;
            setDebugStatus(isFailed ? 'failed' : 'passed');
            if (isFailed) {
               toast.warning("A potential security risk was detected and blocked.")
            }
        }, 1100);

        setTimeout(() => setSignatureStatus('passed'), 1000);
        setTimeout(() => setHashStatus('passed'), 1200);

        setTimeout(() => toast.success("All security checks completed."), 1500);
    }, []);

    // Run checks on component mount
    useEffect(() => {
        runAllChecks();
    }, [runAllChecks]);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Privacy & Security</h1>
                <Button onClick={runAllChecks}>Re-run Checks</Button>
            </div>
            
             <Card className="animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Shield className="h-6 w-6" />
                        <CardTitle>Global Security Status</CardTitle>
                    </div>
                    <CardDescription>
                        Real-time overview of app permissions, device integrity, and anti-tamper measures across the user base.
                    </CardDescription>
                </CardHeader>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Permissions Card */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
                    <CardHeader>
                        <CardTitle>Permission Status</CardTitle>
                        <CardDescription>Status of permissions required for core functionality.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <CheckItem icon={<Camera className="h-5 w-5 text-blue-500" />} status={cameraStatus} label="Camera Access" description="Required for QR code scanning." />
                        <CheckItem icon={<Mic className="h-5 w-5 text-blue-500" />} status={micStatus} label="Microphone Access" description="Required for Ultrasonic mode." />
                        <CheckItem icon={<ScreenShare className="h-5 w-5 text-blue-500" />} status={screenRecStatus} label="Screen Recording" description="Detection is always active." />
                        <CheckItem icon={<LocateFixed className="h-5 w-5 text-gray-400" />} status={locationStatus} label="Location Access" description="Currently disabled (no geofencing)." />
                    </CardContent>
                </Card>
                
                {/* Anti-Tamper Card */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
                    <CardHeader>
                        <CardTitle>Anti-Tamper Protection</CardTitle>
                        <CardDescription>Monitors for device and runtime modifications.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <CheckItem icon={<Smartphone className="h-5 w-5 text-green-500" />} status={rootStatus} label="Root/Jailbreak" description="Verifies OS integrity." />
                        <CheckItem icon={<Smartphone className="h-5 w-5 text-green-500" />} status={emulatorStatus} label="VM/Emulator" description="Ensures use on a physical device." />
                        <CheckItem icon={<ShieldAlert className="h-5 w-5 text-red-500" />} status={debugStatus} label="Debugging Mode" description="Checks for attached debuggers." />
                    </CardContent>
                </Card>

                {/* App Integrity Card */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
                    <CardHeader>
                        <CardTitle>App Integrity Verification</CardTitle>
                        <CardDescription>Ensures the application has not been modified.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <CheckItem icon={<ShieldCheck className="h-5 w-5 text-purple-500" />} status={signatureStatus} label="App Signature" description="Verifies the app's signing certificate." />
                        <CheckItem icon={<ShieldCheck className="h-5 w-5 text-purple-500" />} status={hashStatus} label="Binary Hash" description="Matches the app's checksum." />
                    </CardContent>
                </Card>

            </div>
        </main>
    );
}
