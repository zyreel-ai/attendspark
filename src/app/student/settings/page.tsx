
'use client';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2, RefreshCw, Smartphone, Mic, Camera, KeyRound, ShieldAlert, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import BottomNavigation from '@/components/BottomNavigation';

type CheckStatus = 'checking' | 'ok' | 'failed';

const StatusIcon = ({ status }: { status: CheckStatus }) => {
    if (status === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
    if (status === 'ok') return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (status === 'failed') return <XCircle className="h-5 w-5 text-red-500" />;
    return null;
};

const CheckItem = ({ icon, status, label }: { icon: React.ReactNode, status: CheckStatus, label: string }) => (
    <div className="flex items-center justify-between text-sm p-2 rounded-lg transition-colors hover:bg-muted/50">
        <div className="flex items-center gap-3">
            {icon}
            <span className="font-medium">{label}</span>
        </div>
        <StatusIcon status={status} />
    </div>
);


export default function StudentSettingsPage() {
    const router = useRouter();

    const [ultrasonicHealth, setUltrasonicHealth] = useState<CheckStatus>('checking');
    const [cameraIntegrity, setCameraIntegrity] = useState<CheckStatus>('checking');
    const [deviceBound, setDeviceBound] = useState<CheckStatus>('checking');
    const [tokenStatus, setTokenStatus] = useState<CheckStatus>('checking');
    const [proxyRisk, setProxyRisk] = useState<CheckStatus>('checking');

    const [trustScore, setTrustScore] = useState(0);

    const calculateTrustScore = useCallback(() => {
        const statuses = [ultrasonicHealth, cameraIntegrity, deviceBound, tokenStatus, proxyRisk];
        const okCount = statuses.filter(s => s === 'ok').length;
        const newScore = Math.round((okCount / statuses.length) * 100);
        setTrustScore(newScore);
    }, [ultrasonicHealth, cameraIntegrity, deviceBound, tokenStatus, proxyRisk]);

    const runAllChecks = useCallback(() => {
        const checks = [
            { setter: setUltrasonicHealth, delay: 500, successRate: 0.9 },
            { setter: setCameraIntegrity, delay: 700, successRate: 0.95 },
            { setter: setDeviceBound, delay: 300, successRate: 1.0 },
            { setter: setTokenStatus, delay: 400, successRate: 1.0 },
            { setter: setProxyRisk, delay: 900, successRate: 0.98 },
        ];
        
        checks.forEach(check => {
            check.setter('checking');
            setTimeout(() => {
                check.setter(Math.random() < check.successRate ? 'ok' : 'failed');
            }, check.delay);
        });

    }, []);

    useEffect(() => {
        runAllChecks();
    }, [runAllChecks]);

    useEffect(() => {
        calculateTrustScore();
    }, [calculateTrustScore]);

    const runSingleCheck = (setter: React.Dispatch<React.SetStateAction<CheckStatus>>, name: string) => {
        setter('checking');
        toast.info(`Running ${name} check...`);
        setTimeout(() => {
            setter(Math.random() < 0.9 ? 'ok' : 'failed');
            toast.success(`${name} check complete.`);
        }, 1500);
    };
    
    const isEligible = ultrasonicHealth === 'ok' && cameraIntegrity === 'ok' && deviceBound === 'ok' && tokenStatus === 'ok' && proxyRisk === 'ok';

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <div className="space-y-6">
                    <Card className="animate-slideUpAndFade">
                        <CardHeader>
                            <CardTitle>Device & Security</CardTitle>
                            <CardDescription>Your device's real-time status for secure attendance marking.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-sm font-medium text-muted-foreground">Device Trust Score</span>
                                    <span className={`text-lg font-bold ${trustScore > 80 ? 'text-green-600' : trustScore > 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                        {trustScore}%
                                    </span>
                                </div>
                                <Progress value={trustScore} />
                            </div>
                            <div className={`flex items-center justify-center gap-3 p-3 rounded-lg text-center ${isEligible ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {isEligible ? <CheckCircle className="h-5 w-5"/> : <XCircle className="h-5 w-5" />}
                                <h3 className="font-semibold text-lg">{isEligible ? 'Attendance Eligible' : 'Attendance Blocked'}</h3>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
                        <CardHeader>
                            <CardTitle>Security Checklist</CardTitle>
                            <CardDescription>All checks must pass to be eligible for attendance.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CheckItem icon={<Smartphone className="h-5 w-5" />} label="Device is Bound" status={deviceBound} />
                            <CheckItem icon={<KeyRound className="h-5 w-5" />} label="Security Tokens Valid" status={tokenStatus} />
                            <CheckItem icon={<Mic className="h-5 w-5" />} label="Ultrasonic Health" status={ultrasonicHealth} />
                            <CheckItem icon={<Camera className="h-5 w-5" />} label="Camera Integrity" status={cameraIntegrity} />
                            <CheckItem icon={<ShieldAlert className="h-5 w-5" />} label="Proxy Risk" status={proxyRisk} />
                        </CardContent>
                    </Card>

                    <Card className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
                        <CardHeader>
                            <CardTitle>Manual Diagnostics</CardTitle>
                            <CardDescription>If you're facing issues, you can re-run individual checks.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Button variant="outline" onClick={() => runSingleCheck(setUltrasonicHealth, 'ultrasonic')}>
                                <Mic className="mr-2 h-4 w-4" /> Test Ultrasonic
                            </Button>
                            <Button variant="outline" onClick={() => runSingleCheck(setCameraIntegrity, 'camera integrity')}>
                                <Camera className="mr-2 h-4 w-4" /> Test Camera
                            </Button>
                            <Button variant="outline" onClick={() => runSingleCheck(setTokenStatus, 'token sync')}>
                                <KeyRound className="mr-2 h-4 w-4" /> Sync Tokens
                            </Button>
                            <Button variant="outline" onClick={() => toast.info('Device binding can only be reset by an administrator.')}>
                                <Smartphone className="mr-2 h-4 w-4" /> Reset Binding
                            </Button>
                            <Button className="sm:col-span-2" onClick={runAllChecks}>
                                <RefreshCw className="mr-2 h-4 w-4" /> Re-run All Checks
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}
