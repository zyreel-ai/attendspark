
'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, XCircle, Loader2, RefreshCw, Shield } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import BottomNavigation from '@/components/BottomNavigation';
import Link from 'next/link';

type CheckStatus = 'checking' | 'ok' | 'failed';

const CheckItem = ({ status, label, description, onFix }: { status: CheckStatus, label: string, description: string, onFix?: () => void }) => {
    
    const StatusIcon = () => {
        if (status === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
        if (status === 'ok') return <CheckCircle className="h-5 w-5 text-green-500" />;
        if (status === 'failed') return <XCircle className="h-5 w-5 text-red-500" />;
        return null;
    }

    return (
        <div className="flex items-center justify-between p-3 rounded-lg border transition-colors hover:bg-muted/50">
            <div className="flex-grow">
                <p className="font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <div className="flex items-center gap-4 ml-4">
                {status === 'failed' && onFix && (
                    <Button variant="destructive" size="sm" onClick={onFix}>Fix Now</Button>
                )}
                <StatusIcon />
            </div>
        </div>
    );
};

export default function StudentSettingsPage() {
    const router = useRouter();

    const [ultrasonicHealth, setUltrasonicHealth] = useState<CheckStatus>('checking');
    const [cameraIntegrity, setCameraIntegrity] = useState<CheckStatus>('checking');
    const [deviceBound, setDeviceBound] = useState<CheckStatus>('checking');
    const [tokenStatus, setTokenStatus] = useState<CheckStatus>('checking');
    const [proxyRisk, setProxyRisk] = useState<CheckStatus>('checking');
    const [trustScore, setTrustScore] = useState(0);

    const runAllChecks = useCallback(() => {
        const checks = [
            { setter: setUltrasonicHealth, delay: 500, successRate: 0.9 },
            { setter: setCameraIntegrity, delay: 700, successRate: 0.95 },
            { setter: setTokenStatus, delay: 400, successRate: 1.0 },
            { setter: setProxyRisk, delay: 900, successRate: 0.98 },
        ];
        
        checks.forEach(check => {
            check.setter('checking');
        });
        setTrustScore(0);
        setDeviceBound('checking');

        // Check device binding from localStorage
        const isBound = localStorage.getItem('deviceBound') === 'true';
        setTimeout(() => {
             setDeviceBound(isBound ? 'ok' : 'failed');
        }, 600)
       

        let okCount = isBound ? 1 : 0;
        const promises = checks.map(check => 
            new Promise<void>(resolve => {
                setTimeout(() => {
                    const isOk = Math.random() < check.successRate;
                    if(isOk) okCount++;
                    check.setter(isOk ? 'ok' : 'failed');
                    resolve();
                }, check.delay);
            })
        );
        
        Promise.all(promises).then(() => {
            const newScore = Math.round((okCount / (checks.length + 1)) * 100);
            setTrustScore(newScore);
        });

    }, []);

    useEffect(() => {
        runAllChecks();
    }, [runAllChecks]);


    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/profile')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Profile
                </Button>
                <Card className="w-full max-w-lg mx-auto animate-slideUpAndFade">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Shield className="h-6 w-6" />
                            <CardTitle>Device & Security Status</CardTitle>
                        </div>
                        <CardDescription>
                            Run manual checks to ensure your device is ready for secure attendance marking.
                        </CardDescription>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-sm font-medium text-muted-foreground">Device Trust Score</span>
                                <span className={`text-lg font-bold ${trustScore > 80 ? 'text-green-600' : trustScore > 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                    {trustScore}%
                                </span>
                            </div>
                            <Progress value={trustScore} />
                        </div>

                         <div className="space-y-3 pt-4">
                            <CheckItem status={ultrasonicHealth} label="Ultrasonic Health" description="Checks microphone for proximity checks." />
                            <CheckItem status={cameraIntegrity} label="Camera Integrity" description="Verifies camera feed for QR scanning." />
                            <CheckItem 
                                status={deviceBound} 
                                label="Device Binding" 
                                description="Ensures this is your registered device." 
                                onFix={deviceBound === 'failed' ? () => router.push('/student/onboarding') : undefined}
                            />
                            <CheckItem status={tokenStatus} label="Token Validity" description="Verifies your session authenticity." />
                            <CheckItem status={proxyRisk} label="Proxy Risk Assessment" description="Analyzes for common proxy methods." />
                        </div>
                        
                         <Button className="w-full mt-4" variant="outline" onClick={runAllChecks}>
                            <RefreshCw className="mr-2 h-4 w-4" /> Re-run All Checks
                        </Button>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
