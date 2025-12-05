
'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShieldAlert, GpsFixed, UserX, WifiOff, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const mockAlerts = [
    { id: 'a1', type: 'Proxy Suspicion', person: 'Ravi Kumar (21CS088)', severity: 'Critical', timestamp: '2024-07-29 10:05 AM' },
    { id: 'a2', type: 'GPS Mismatch', person: 'Dr. Anjali Verma', severity: 'Warning', timestamp: '2024-07-29 09:31 AM' },
    { id: 'a3', type: 'Faculty Absence', person: 'Mr. Suresh Kumar', severity: 'Critical', timestamp: '2024-07-29 09:00 AM' },
    { id: 'a4', type: 'Device Spoofing', person: 'Priya Singh (22EC012)', severity: 'Warning', timestamp: '2024-07-28 02:15 PM' },
    { id: 'a5', type: 'High Absence Rate', person: 'Ankit Sharma (20ME045)', severity: 'Low', timestamp: '2024-07-28 05:00 PM' },
];

const severityColors: Record<string, string> = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    Warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-blue-100 text-blue-800 border-blue-200',
}

const alertIcons: Record<string, React.ReactNode> = {
    'Proxy Suspicion': <ShieldAlert className="h-5 w-5 text-red-500" />,
    'GPS Mismatch': <GpsFixed className="h-5 w-5 text-yellow-500" />,
    'Faculty Absence': <WifiOff className="h-5 w-5 text-red-600" />,
    'Device Spoofing': <UserX className="h-5 w-5 text-yellow-600" />,
    'High Absence Rate': <AlertTriangle className="h-5 w-5 text-blue-500" />,
}

export default function HODAlertsPage() {
    
    const handleResolve = (alertId: string) => {
        toast.success(`Alert ${alertId} marked as resolved.`);
    }

    const criticalAlerts = mockAlerts.filter(a => a.severity === 'Critical').length;
    const warningAlerts = mockAlerts.filter(a => a.severity === 'Warning').length;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Department Alerts</h1>
                <p className="text-muted-foreground">Suspicious or abnormal activities detected within your department.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
                        <ShieldAlert className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold text-red-600">{criticalAlerts}</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Warnings</CardTitle>
                         <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold text-yellow-600">{warningAlerts}</div></CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Pending</CardTitle>
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">{mockAlerts.length}</div></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Alerts Inbox</CardTitle>
                    <CardDescription>Review and resolve all pending alerts for your department.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Alert Type</TableHead>
                                    <TableHead>Person Involved</TableHead>
                                    <TableHead>Severity</TableHead>
                                    <TableHead>Timestamp</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {mockAlerts.map(alert => (
                                    <TableRow key={alert.id}>
                                        <TableCell className="font-medium flex items-center gap-2">
                                            {alertIcons[alert.type] || <AlertTriangle className="h-5 w-5"/>}
                                            {alert.type}
                                        </TableCell>
                                        <TableCell>{alert.person}</TableCell>
                                        <TableCell><Badge className={severityColors[alert.severity]}>{alert.severity}</Badge></TableCell>
                                        <TableCell>{alert.timestamp}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" size="sm" onClick={() => handleResolve(alert.id)}>Resolve</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

        </main>
    );
}
