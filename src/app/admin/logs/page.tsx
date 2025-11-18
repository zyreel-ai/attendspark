
'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Download, Trash2, RefreshCcw, KeyRound, Smartphone, Radio, Camera, ShieldAlert, AlertTriangle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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

export default function LogsPage() {

    const handleDownload = () => {
        toast.success("Log export started.", {
            description: "A secure download link will be sent to your administrator email."
        });
    }
    
    const handleReset = () => {
        if (confirm("Are you sure you want to reset all logs? This action cannot be undone and is for maintenance purposes only.")) {
            toast.warning("All system logs have been reset.");
        }
    }

    const handleClearCache = () => {
        toast.info("Diagnostic cache has been cleared.");
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <h1 className="text-2xl font-semibold">Logs & Diagnostics</h1>
            
            <Card className="animate-slideUpAndFade">
                <CardHeader>
                    <CardTitle>Log Management</CardTitle>
                    <CardDescription>Access and manage system-wide diagnostic logs. For debugging and student support.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-2">
                    <Button onClick={handleDownload}><Download className="mr-2 h-4 w-4" /> Download All Logs</Button>
                    <Button onClick={handleReset} variant="destructive"><Trash2 className="mr-2 h-4 w-4" /> Reset Logs</Button>
                    <Button onClick={handleClearCache} variant="outline"><RefreshCcw className="mr-2 h-4 w-4" /> Clear Diagnostic Cache</Button>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {logCategories.map((category, index) => (
                    <Card key={category.id} className="animate-slideUpAndFade" style={{ animationDelay: `${100 * (index + 1)}ms` }}>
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
