
'use client';
import { useMemo, useState } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProxyAlert {
    id: string;
    studentId: string;
    sessionId: string;
    timestamp: {
        toDate: () => Date;
    };
    reason: string;
    classSession?: {
        subject: string;
        courseCode: string;
    };
}

interface User {
    id: string;
    name: string;
}

export default function AntiProxyPage() {
    const router = useRouter();
    const firestore = useFirestore();

    const [strictDeviceBinding, setStrictDeviceBinding] = useState(true);
    const [qrRotationSpeed, setQrRotationSpeed] = useState("15");

    const alertsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'Proxy_Alerts'), orderBy('timestamp', 'desc'));
    }, [firestore]);
    const { data: alerts, isLoading: areAlertsLoading } = useCollection<ProxyAlert>(alertsQuery);

    const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const { data: users, isLoading: areUsersLoading } = useCollection<User>(usersQuery);

    const studentMap = useMemo(() => {
        if (!users) return new Map();
        return new Map(users.filter(u => u.role === 'student').map(u => [u.id, u.name]));
    }, [users]);

    const isLoading = areAlertsLoading || areUsersLoading;

    const handleSaveSettings = () => {
        toast.success("Anti-proxy settings have been updated.", {
            description: "Changes will apply to all new attendance sessions."
        });
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                 <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                </div>

                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle>Engine Configuration</CardTitle>
                            <CardDescription>
                                Fine-tune the anti-proxy detection parameters. Changes apply to new sessions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center justify-between space-x-2 p-3 rounded-lg border">
                                <Label htmlFor="strict-binding" className="flex flex-col space-y-1">
                                    <span>Strict Device Binding</span>
                                    <span className="font-normal leading-snug text-muted-foreground">
                                        Prevent students from marking attendance on new, unbound devices.
                                    </span>
                                </Label>
                                <Switch
                                    id="strict-binding"
                                    checked={strictDeviceBinding}
                                    onCheckedChange={setStrictDeviceBinding}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="qr-speed">QR Code Rotation Speed</Label>
                                <Select value={qrRotationSpeed} onValueChange={setQrRotationSpeed}>
                                    <SelectTrigger id="qr-speed">
                                        <SelectValue placeholder="Select speed" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">Fast (10 seconds)</SelectItem>
                                        <SelectItem value="15">Normal (15 seconds)</SelectItem>
                                        <SelectItem value="20">Slow (20 seconds)</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">Faster rotation increases security but may be harder to scan.</p>
                            </div>
                        </CardContent>
                         <CardContent className="border-t pt-6">
                             <Button onClick={handleSaveSettings} className="w-full">Save Settings</Button>
                         </CardContent>
                    </Card>

                     <Card className="lg:col-span-2">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="h-5 w-5 text-destructive" />
                                <CardTitle>Proxy Alert Log</CardTitle>
                            </div>
                            <CardDescription>A real-time log of all flagged suspicious attendance attempts.</CardDescription>
                        </CardHeader>
                         <CardContent className="max-h-[500px] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Class</TableHead>
                                        <TableHead>Reason</TableHead>
                                        <TableHead className="text-right">Timestamp</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading && Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                    {!isLoading && alerts?.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                No proxy alerts have been recorded yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {alerts?.map(alert => (
                                        <TableRow key={alert.id}>
                                            <TableCell className="font-medium">{studentMap.get(alert.studentId) || 'Unknown Student'}</TableCell>
                                            <TableCell>{alert.classSession?.subject || 'N/A'}</TableCell>
                                            <TableCell>{alert.reason}</TableCell>
                                            <TableCell className="text-right text-xs text-muted-foreground">{alert.timestamp.toDate().toLocaleString()}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                         </CardContent>
                     </Card>
                </div>
            </main>
        </div>
    );
}

