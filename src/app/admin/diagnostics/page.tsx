
'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2, Play, Camera, Shield, KeyRound, Lightbulb, LightbulbOff, Download, Trash2, RefreshCcw, Radio, Smartphone, AlertTriangle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type CheckStatus = 'idle' | 'checking' | 'passed' | 'failed' | 'warning';

const logCategories = [
    { id: 'token', title: 'Token Logs', icon: <KeyRound className="h-5 w-5" />, description: 'Authentication and session token events.', mockLogs: [
        { level: 'Info', message: 'Session token issued for student_A.', time: '2m ago' },
        { level: 'Info', message: 'Device token verified for faculty_B.', time: '5m ago' },
    ]},
    { id: 'binding', title: 'Device Binding Logs', icon: <Smartphone className="h-5 w-5" />, description: 'Device fingerprinting and binding events.', mockLogs: [
        { level: 'Success', message: 'New device bound for student_C.', time: '1h ago' },
        { level: 'Warning', message: 'Device change detected for student_D.', time: '3h ago' },
    ]},
    { id: 'ultrasonic', title: 'Ultrasonic Logs', icon: <Radio className="h-5 w-5" />, description: 'Ultrasonic proximity verification attempts.', mockLogs: [
        { level: 'Success', message: 'Signal match for student_A in session_1.', time: '2m ago' },
        { level: 'Error', message: 'High distortion detected for student_E.', time: '10m ago' },
    ]},
    { id: 'camera', title: 'Camera Integrity Logs', icon: <Camera className="h-5 w-5" />, description: 'Checks for screen recording and overlays.', mockLogs: [
        { level: 'Info', message: 'Camera feed integrity check passed.', time: '1s ago' },
    ]},
    { id: 'proxy', title: 'Proxy Attempt Logs', icon: <ShieldAlert className="h-5 w-5" />, description: 'High-level proxy attempt flags.', mockLogs: [
        { level: 'Critical', message: 'Critical proxy attempt flagged for student_F.', time: '2d ago' },
    ]},
    { id: 'qr', title: 'QR Scan Failures', icon: <AlertTriangle className="h-5 w-5" />, description: 'Failed or invalid QR code scans.', mockLogs: [
        { level: 'Warning', message: 'Stale QR code scanned by student_G.', time: '1d ago' },
    ]},
    { id: 'session', title: 'Session Expiry Logs', icon: <Clock className="h-5 w-5" />, description: 'Session start, end, and expiry events.', mockLogs: [
        { level: 'Info', message: 'Session_2 auto-expired.', time: '8h ago' },
    ]},
];

const levelVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
    'Info': 'default',
    'Success': 'default',
    'Warning': 'secondary',
    'Error': 'destructive',
    'Critical': 'destructive'
};


const StatusIcon = ({ status }: { status: CheckStatus }) => {
    if (status === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
    if (status === 'passed') return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (status === 'failed') return <XCircle className="h-5 w-5 text-red-500" />;
    if (status === 'warning') return <Shield className="h-5 w-5 text-yellow-500" />;
    return <div className="h-5 w-5" />; // Placeholder
};

const AudioWaveform = ({ isAnalyzing }: { isAnalyzing: boolean }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!isAnalyzing || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        const draw = () => {
            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);
            ctx.strokeStyle = 'hsl(var(--primary))';
            ctx.lineWidth = 2;
            ctx.beginPath();
            let x = 0;
            const sliceWidth = width * 1.0 / 100;

            for (let i = 0; i <= 100; i++) {
                const v = height / 2;
                const y = v + Math.sin(i * 0.5 + Date.now() * 0.01) * v * Math.random();
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
                x += sliceWidth;
            }
            ctx.stroke();
            animationFrameId = requestAnimationFrame(draw);
        };
        draw();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [isAnalyzing]);

    return <canvas ref={canvasRef} width="200" height="50" className={`transition-opacity duration-300 ${isAnalyzing ? 'opacity-100' : 'opacity-0'}`} />;
};

export default function DiagnosticsPage() {
    const [ultrasonicStatus, setUltrasonicStatus] = useState<CheckStatus>('idle');
    const [qrStatus, setQrStatus] = useState<CheckStatus>('idle');
    const [tokenStatus, setTokenStatus] = useState<CheckStatus>('idle');
    const [isAnalyzingAudio, setIsAnalyzingAudio] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [lightLevel, setLightLevel] = useState(0);

    const runUltrasonicTest = () => {
        setUltrasonicStatus('checking');
        setIsAnalyzingAudio(true);
        toast.info("Testing ultrasonic channel...");
        setTimeout(() => {
            const success = Math.random() > 0.15; // 85% chance of success
            if (success) {
                setUltrasonicStatus('passed');
                toast.success("Ultrasonic channel passed all checks.");
            } else {
                setUltrasonicStatus('failed');
                toast.error("Ultrasonic channel failed: High risk of microphone proxy detected.");
            }
            setIsAnalyzingAudio(false);
        }, 3000);
    };

    const runQrTest = useCallback(() => {
        setQrStatus('checking');
        toast.info("Testing QR scanner integrity...");
        
        // Turn on camera
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
            .then(stream => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setIsCameraOn(true);
                }
                // Simulate checks
                setTimeout(() => {
                    const success = Math.random() > 0.2; // 80% chance of success
                    if (success) {
                        setQrStatus('passed');
                        toast.success("QR scanner integrity is secure.");
                    } else {
                        setQrStatus('failed');
                        toast.error("Scanner integrity compromised: Overlay or emulator detected.");
                    }
                     // Turn off camera
                    stream.getTracks().forEach(track => track.stop());
                    setIsCameraOn(false);
                }, 3500);
            })
            .catch(() => {
                setQrStatus('failed');
                toast.error("Could not access camera for QR integrity test.");
            });
    }, []);

    const runTokenTest = () => {
        setTokenStatus('checking');
        toast.info("Verifying token authenticity...");
        setTimeout(() => {
            const success = Math.random() > 0.1; // 90% chance of success
            if (success) {
                setTokenStatus('passed');
                toast.success("Token cryptography is valid and secure.");
            } else {
                setTokenStatus('failed');
                toast.error("Token authenticity check failed: Invalid signature.");
            }
        }, 2000);
    };

    const handleDownloadLogs = () => {
        toast.success("Log export started.", {
            description: "A secure download link will be sent to your administrator email."
        });
    }
    
    const handleResetLogs = () => {
        if (confirm("Are you sure you want to reset all logs? This action cannot be undone and is for maintenance purposes only.")) {
            toast.warning("All system logs have been reset.");
        }
    }

    const handleClearCache = () => {
        toast.info("Diagnostic cache has been cleared.");
    }


    useEffect(() => {
        if (isCameraOn && videoRef.current) {
            const interval = setInterval(() => {
                setLightLevel(Math.random() * 100);
            }, 500);
            return () => clearInterval(interval);
        }
    }, [isCameraOn]);


    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <h1 className="text-2xl font-semibold">System Diagnostics & Logs</h1>
            
             <Card className="animate-slideUpAndFade">
                <CardHeader>
                    <CardTitle>Log Management</CardTitle>
                    <CardDescription>Access and manage system-wide diagnostic logs. For debugging and student support.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-2">
                    <Button onClick={handleDownloadLogs}><Download className="mr-2 h-4 w-4" /> Download All Logs</Button>
                    <Button onClick={handleResetLogs} variant="destructive"><Trash2 className="mr-2 h-4 w-4" /> Reset Logs</Button>
                    <Button onClick={handleClearCache} variant="outline"><RefreshCcw className="mr-2 h-4 w-4" /> Clear Diagnostic Cache</Button>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Ultrasonic Health Check */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
                    <CardHeader>
                        <CardTitle>Ultrasonic Health Check</CardTitle>
                        <CardDescription>Tests the device's ability to securely handle ultrasonic signals for proximity verification.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-lg border">
                           <div className="flex items-center gap-4">
                             <AudioWaveform isAnalyzing={isAnalyzingAudio} />
                           </div>
                           <StatusIcon status={ultrasonicStatus} />
                        </div>
                        <p className="text-xs text-muted-foreground">Checks: Frequency response, distortion, background noise, echo delay, and replay attack vectors.</p>
                    </CardContent>
                    <CardContent>
                         <Button onClick={runUltrasonicTest} className="w-full" disabled={ultrasonicStatus === 'checking'}>
                            {ultrasonicStatus === 'checking' ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : <><Play className="mr-2 h-4 w-4" /> Test Ultrasonic Channel</>}
                        </Button>
                    </CardContent>
                </Card>

                {/* Secure QR Scanner Test */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
                    <CardHeader>
                        <CardTitle>Secure QR Scanner Test</CardTitle>
                        <CardDescription>Verifies the integrity of the camera feed to prevent screenshot or emulator-based proxy.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col items-center justify-center p-3 rounded-lg border gap-4">
                            <div className="relative w-full h-32 rounded-md bg-muted overflow-hidden flex items-center justify-center">
                                {isCameraOn ? <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" /> : <Camera className="h-10 w-10 text-muted-foreground" />}
                            </div>
                            <div className="w-full flex justify-between items-center text-sm">
                                <div className="flex items-center gap-2">
                                    {lightLevel > 50 ? <Lightbulb className="h-5 w-5 text-yellow-400" /> : <LightbulbOff className="h-5 w-5 text-muted-foreground" />}
                                    <span>Light Level: {isCameraOn ? lightLevel.toFixed(0) + '%' : 'N/A'}</span>
                                </div>
                                <StatusIcon status={qrStatus} />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground">Checks: Screen recording, camera feed authenticity, framerate, and overlay apps.</p>
                    </CardContent>
                    <CardContent>
                        <Button onClick={runQrTest} className="w-full" disabled={qrStatus === 'checking'}>
                           {qrStatus === 'checking' ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...</> : <><Shield className="mr-2 h-4 w-4" /> Test QR Scanner Integrity</>}
                        </Button>
                    </CardContent>
                </Card>

                {/* Token Authenticity Checker */}
                <Card className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
                    <CardHeader>
                        <CardTitle>Token Authenticity Checker</CardTitle>
                        <CardDescription>Ensures that the cryptographic tokens used for sessions are valid and untampered.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg border">
                            <span className="font-medium">Last Token Refresh</span>
                            <span>{new Date().toLocaleTimeString()}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg border">
                            <span className="font-medium">Token Validity</span>
                            <span className="flex items-center gap-2 text-green-600 font-semibold"><CheckCircle className="h-4 w-4" /> Valid</span>
                        </div>
                         <div className="flex items-center justify-between p-3 rounded-lg border">
                            <span className="font-medium">Crypto Signature</span>
                            <StatusIcon status={tokenStatus} />
                        </div>
                         <p className="text-xs text-muted-foreground">Checks: session_token, device_token, and student_secret_key signatures.</p>
                    </CardContent>
                    <CardContent>
                         <Button onClick={runTokenTest} className="w-full" disabled={tokenStatus === 'checking'}>
                            {tokenStatus === 'checking' ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking...</> : <><KeyRound className="mr-2 h-4 w-4" /> Check Token Signature</>}
                        </Button>
                    </CardContent>
                </Card>
            </div>
            
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                {logCategories.map((category, index) => (
                    <Card key={category.id} className="animate-slideUpAndFade" style={{ animationDelay: `${100 * (index + 4)}ms` }}>
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                {category.icon}
                                <CardTitle>{category.title}</CardTitle>
                            </div>
                            <CardDescription>{category.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="max-h-48 overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[80px]">Level</TableHead>
                                        <TableHead>Message</TableHead>
                                        <TableHead className="text-right w-[80px]">Time</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {category.mockLogs.map((log, logIndex) => (
                                        <TableRow key={logIndex}>
                                            <TableCell><Badge variant={levelVariant[log.level]}>{log.level}</Badge></TableCell>
                                            <TableCell className="text-sm">{log.message}</TableCell>
                                            <TableCell className="text-right text-xs text-muted-foreground">{log.time}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </main>
    );
}
