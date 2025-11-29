
'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Ban, CheckCircle, Smartphone, MoreVertical, User, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Device {
    id: string;
    uid: string; // The user ID this device belongs to
    userName?: string; // Denormalized for display
    active: boolean;
    revoked: boolean;
    platform: string;
    appVersion: string;
    lastSeenAt?: { toDate: () => Date };
}

interface PublicProfile {
    id: string;
    name: string;
}

const DeviceRow = ({ device, onRevoke }: { device: Device; onRevoke: (targetUid: string, deviceId: string) => void }) => {
    
    return (
        <TableRow>
            <TableCell>
                <div className="font-medium">{device.userName || 'Unknown User'}</div>
                <div className="text-xs text-muted-foreground">{device.uid}</div>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
                <Badge variant={device.active && !device.revoked ? "secondary" : "destructive"}>
                    {device.revoked ? 'Revoked' : device.active ? 'Active' : 'Inactive'}
                </Badge>
            </TableCell>
            <TableCell className="hidden md:table-cell">{device.platform} ({device.appVersion})</TableCell>
            <TableCell className="hidden lg:table-cell">{device.lastSeenAt ? device.lastSeenAt.toDate().toLocaleString() : 'Never'}</TableCell>
            <TableCell className="text-right">
                <Button variant="ghost" size="icon" onClick={() => onRevoke(device.uid, device.id)} disabled={device.revoked}>
                    <Ban className="h-4 w-4 text-destructive" />
                </Button>
            </TableCell>
        </TableRow>
    )
}


export default function DeviceManagementPage() {
    const router = useRouter();
    const firestore = useFirestore();

    // Query to get all devices from the index
    const devicesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'device_index'), orderBy('lastSeenAt', 'desc')) : null, [firestore]);
    const { data: devices, isLoading: areDevicesLoading } = useCollection<Device>(devicesQuery);

    // Query to get all user profiles for name mapping
    const profilesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'public_profiles') : null, [firestore]);
    const { data: profiles, isLoading: areProfilesLoading } = useCollection<PublicProfile>(profilesQuery);

    // Create a map for quick user name lookup
    const profileMap = useMemo(() => {
        if (!profiles) return new Map();
        return new Map(profiles.map(p => [p.id, p.name]));
    }, [profiles]);
    
    // Combine device data with user names
    const enrichedDevices = useMemo(() => {
        return devices?.map(device => ({
            ...device,
            id: device.id, // The doc id of device_index is the deviceId
            userName: profileMap.get(device.uid) || 'Unknown User'
        })) || [];
    }, [devices, profileMap]);

    const handleRevokeDevice = async (targetUid: string, deviceId: string) => {
        if (!firestore) return;

        if (!confirm(`Are you sure you want to revoke this device? The user will have to re-bind it to mark attendance.`)) {
            return;
        }

        toast.info("Revoking device access...");
        const functions = getFunctions();
        const revokeDevice = httpsCallable(functions, 'revokeDevice');

        try {
            await revokeDevice({ targetUid, deviceId });
            toast.success("Device has been successfully revoked.");
        } catch (error: any) {
            console.error("Error revoking device:", error);
            toast.error("Failed to revoke device.", { description: error.message });
        }
    }
    
    const isLoading = areDevicesLoading || areProfilesLoading;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Device Management</h1>
                </div>
                
                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Smartphone className="h-6 w-6" />
                            <CardTitle>Bound Device Registry</CardTitle>
                        </div>
                        <CardDescription>
                            Monitor and manage all user devices that are cryptographically bound to the system.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>User</TableHead>
                                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                                    <TableHead className="hidden md:table-cell">Platform</TableHead>
                                    <TableHead className="hidden lg:table-cell">Last Seen</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({length: 5}).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && enrichedDevices.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-muted-foreground py-16">
                                            No devices have been bound to the system yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!isLoading && enrichedDevices.map(device => (
                                    <DeviceRow key={device.id} device={device} onRevoke={handleRevokeDevice} />
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
