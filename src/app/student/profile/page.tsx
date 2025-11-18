
'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Settings, CheckCircle, XCircle, Loader2, RefreshCw, Smartphone, Mic, Camera, KeyRound, ShieldAlert } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';

// --- Types and Mock Data ---

interface StudentProfile {
    collegeName?: string;
    studentID?: string;
    department?: string;
    year?: string;
    semester?: number;
    section?: string;
    admissionYear?: number;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    fullName?: string;
    email?: string;
    name?: string;
}

const mockUser = {
    uid: 'mock_student_id',
    displayName: 'Student',
    email: 'student@example.com',
};

type CheckStatus = 'checking' | 'ok' | 'failed';


// --- Skeleton Component ---

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 animate-pulse">
                <Card className="w-full max-w-lg mx-auto">
                    <CardHeader>
                        <Skeleton className="h-8 w-32" />
                        <Skeleton className="h-4 w-48" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                     <CardFooter>
                        <Skeleton className="h-10 w-24 ml-auto" />
                    </CardFooter>
                </Card>
            </main>
        </div>
    )
}

// --- Reusable UI Components from former Settings page ---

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


// --- Main Page Component ---

export default function StudentProfileAndSettingsPage() {
    const router = useRouter();
    const firestore = useFirestore();

    // --- Profile State & Logic ---
    const studentDocRef = useMemo(() => {
        if (!firestore) return null;
        return doc(firestore, 'users', mockUser.uid);
    }, [firestore]);
    const { data: studentProfile, isLoading: isProfileLoading } = useDoc<StudentProfile>(studentDocRef);
    
    // --- Settings State & Logic ---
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

    // --- Loading and Rendering ---

    if (isProfileLoading || !studentProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/20">
            <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <Card className="w-full max-w-lg mx-auto animate-slideUpAndFade">
                    <Tabs defaultValue="profile">
                        <CardHeader>
                             <div className="flex justify-between items-center">
                                <CardTitle className="text-xl font-semibold">My Account</CardTitle>
                                <TabsList className="grid w-auto grid-cols-2">
                                    <TabsTrigger value="profile">Profile</TabsTrigger>
                                    <TabsTrigger value="security">Security</TabsTrigger>
                                </TabsList>
                             </div>
                        </CardHeader>
                        
                        {/* Profile Tab */}
                        <TabsContent value="profile">
                            <CardContent>
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <h4 className="font-semibold text-lg">Personal Details</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                            <div><span className="font-medium">Name:</span> {studentProfile.name || mockUser.displayName}</div>
                                            <div><span className="font-medium">Email:</span> {studentProfile.email || mockUser.email}</div>
                                            <div><span className="font-medium">Date of Birth:</span> {studentProfile.dateOfBirth || 'N/A'}</div>
                                            <div><span className="font-medium">Gender:</span> {studentProfile.gender || 'N/A'}</div>
                                            <div className="col-span-2"><span className="font-medium">Address:</span> {studentProfile.address || 'N/A'}</div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                         <h4 className="font-semibold text-lg">Academic Details</h4>
                                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                            <div><span className="font-medium">College:</span> {studentProfile.collegeName || 'NA'}</div>
                                            <div><span className="font-medium">Student ID:</span> {studentProfile.studentID || 'N/A'}</div>
                                            <div><span className="font-medium">Department:</span> {studentProfile.department || 'N/A'}</div>
                                            <div><span className="font-medium">Admission Year:</span> {studentProfile.admissionYear || 'N/A'}</div>
                                            <div><span className="font-medium">Year:</span> {studentProfile.year || 'N/A'}</div>
                                            <div><span className="font-medium">Semester:</span> {studentProfile.semester || 'N/A'}</div>
                                            <div><span className="font-medium">Section:</span> {studentProfile.section || 'N/A'}</div>
                                         </div>
                                    </div>
                                </div>
                            </CardContent>
                             <CardFooter className="flex justify-end">
                                <Button variant="outline" onClick={() => router.push('/')}>Logout</Button>
                            </CardFooter>
                        </TabsContent>
                        
                        {/* Security Tab */}
                        <TabsContent value="security">
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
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
                                        <h3 className="font-semibold">{isEligible ? 'Attendance Eligible' : 'Attendance Blocked'}</h3>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                     <h4 className="font-semibold text-md">Security Checklist</h4>
                                     <CheckItem icon={<Smartphone className="h-5 w-5" />} label="Device is Bound" status={deviceBound} />
                                     <CheckItem icon={<KeyRound className="h-5 w-5" />} label="Security Tokens Valid" status={tokenStatus} />
                                     <CheckItem icon={<Mic className="h-5 w-5" />} label="Ultrasonic Health" status={ultrasonicHealth} />
                                     <CheckItem icon={<Camera className="h-5 w-5" />} label="Camera Integrity" status={cameraIntegrity} />
                                     <CheckItem icon={<ShieldAlert className="h-5 w-5" />} label="Proxy Risk" status={proxyRisk} />
                                </div>
                                <div className="space-y-3 pt-2">
                                    <h4 className="font-semibold text-md">Manual Diagnostics</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <Button variant="outline" size="sm" onClick={() => runSingleCheck(setUltrasonicHealth, 'ultrasonic')}>
                                            <Mic className="mr-2 h-4 w-4" /> Test Ultrasonic
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={() => runSingleCheck(setCameraIntegrity, 'camera integrity')}>
                                            <Camera className="mr-2 h-4 w-4" /> Test Camera
                                        </Button>
                                    </div>
                                    <Button className="w-full" onClick={runAllChecks}>
                                        <RefreshCw className="mr-2 h-4 w-4" /> Re-run All Checks
                                    </Button>
                                </div>
                            </CardContent>
                        </TabsContent>
                    </Tabs>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
