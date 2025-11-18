
'use client';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Clock, Smartphone, Mic } from 'lucide-react';

type Status = 'checking' | 'ok' | 'error';

export default function DeviceStatusWidget() {
    const [micStatus, setMicStatus] = useState<Status>('checking');
    const [timeStatus, setTimeStatus] = useState<Status>('checking');
    const [deviceBound, setDeviceBound] = useState<Status>('checking');

    useEffect(() => {
        // Check Microphone Permissions
        navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
            setMicStatus(permissionStatus.state === 'granted' ? 'ok' : 'error');
            permissionStatus.onchange = () => {
                setMicStatus(permissionStatus.state === 'granted' ? 'ok' : 'error');
            };
        }).catch(() => {
            // This can happen in secure contexts or unsupported browsers
            setMicStatus('error');
        });
        
        // In a real app, you would check time sync against a server and device binding status
        // For this demo, we'll just mock them as 'ok' after a short delay
        setTimeout(() => setTimeStatus('ok'), 500);
        setTimeout(() => setDeviceBound('ok'), 800);

    }, []);

    const StatusItem = ({ icon, label, status }: { icon: React.ReactNode, label: string, status: Status }) => {
        const statusMap = {
            checking: { text: 'Checking...', color: 'bg-yellow-100 text-yellow-800' },
            ok: { text: 'OK', color: 'bg-green-100 text-green-800' },
            error: { text: 'Error', color: 'bg-red-100 text-red-800' },
        };
        return (
            <div className="flex items-center justify-between p-2 rounded-md transition-colors hover:bg-muted/50">
                <div className="flex items-center gap-2">
                    {icon}
                    <span className="text-sm font-medium">{label}</span>
                </div>
                <Badge className={`${statusMap[status].color} hover:${statusMap[status].color}`}>
                    {status === 'ok' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                    {status === 'error' && <XCircle className="h-3 w-3 mr-1" />}
                    {statusMap[status].text}
                </Badge>
            </div>
        );
    };

    return (
        <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Pre-Session Device Check</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0 space-y-1">
                <StatusItem icon={<Mic className="h-4 w-4" />} label="Microphone" status={micStatus} />
                <StatusItem icon={<Clock className="h-4 w-4" />} label="Time Sync" status={timeStatus} />
                <StatusItem icon={<Smartphone className="h-4 w-4" />} label="Device Bound" status={deviceBound} />
            </CardContent>
        </Card>
    );
}
