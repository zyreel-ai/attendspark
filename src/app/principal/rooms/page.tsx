
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection, query, doc, deleteDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface Room {
    id: string;
    code: string;
    name: string;
    building?: string;
    floor?: string;
}

function RoomFormDialog({ isOpen, onOpenChange, room, onSave, isSaving }: { isOpen: boolean, onOpenChange: (open: boolean) => void, room: Room | null, onSave: (data: Omit<Room, 'id'>) => void, isSaving: boolean }) {
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [building, setBuilding] = useState('');
    const [floor, setFloor] = useState('');
    
    useEffect(() => {
        if (room) {
            setCode(room.code);
            setName(room.name);
            setBuilding(room.building || '');
            setFloor(room.floor || '');
        } else {
            setCode('');
            setName('');
            setBuilding('');
            setFloor('');
        }
    }, [room]);

    const handleSave = () => {
        if (!code || !name) {
            toast.error("Room Code and Name are required.");
            return;
        }
        onSave({ code, name, building, floor });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{room ? 'Edit Room' : 'Add New Room'}</DialogTitle>
                    <DialogDescription>Fill in the details for the physical room location.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="code">Room Code *</Label>
                        <Input id="code" value={code} onChange={e => setCode(e.target.value)} placeholder="e.g., ENG-101" disabled={isSaving}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="name">Room Name *</Label>
                        <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Engineering Block - Room 101" disabled={isSaving}/>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="building">Building</Label>
                            <Input id="building" value={building} onChange={e => setBuilding(e.target.value)} placeholder="e.g., Engineering Block" disabled={isSaving}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="floor">Floor</Label>
                            <Input id="floor" value={floor} onChange={e => setFloor(e.target.value)} placeholder="e.g., 1st Floor" disabled={isSaving}/>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Room'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function RoomsPage() {
    const firestore = useFirestore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<Room | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const roomsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms')) : null, [firestore]);
    const { data: rooms, isLoading } = useCollection<Room>(roomsQuery);

    const handleAddNew = () => {
        setEditingRoom(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (room: Room) => {
        setEditingRoom(room);
        setIsDialogOpen(true);
    };

    const handleDelete = async (room: Room) => {
        if (!firestore) return;
        if (window.confirm(`Are you sure you want to delete room "${room.name}"? This cannot be undone.`)) {
            try {
                await deleteDoc(doc(firestore, 'rooms', room.id));
                toast.success(`Room "${room.name}" has been deleted.`);
            } catch (error) {
                console.error("Error deleting room: ", error);
                toast.error("Failed to delete room.");
            }
        }
    };

    const handleSave = (roomData: Omit<Room, 'id'>) => {
        if (!firestore) return;
        setIsSaving(true);
        const promise = editingRoom
            ? updateDocumentNonBlocking(doc(firestore, 'rooms', editingRoom.id), roomData)
            : addDocumentNonBlocking(collection(firestore, 'rooms'), roomData);
        
        promise.then(() => {
            toast.success(`Room "${roomData.name}" has been ${editingRoom ? 'updated' : 'added'}.`);
            setIsDialogOpen(false);
        }).catch((error) => {
            console.error("Error saving room:", error);
            toast.error("Failed to save room.");
        }).finally(() => {
            setIsSaving(false);
        });
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Room & Anchor Management</h1>
                    <Button size="sm" onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Room
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Rooms</CardTitle>
                        <CardDescription>Manage all physical locations and their verification anchors (Wi-Fi, BLE, GPS).</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Code</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Building/Floor</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && rooms?.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                            No rooms found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!isLoading && rooms?.map(room => (
                                    <TableRow key={room.id}>
                                        <TableCell>{room.code}</TableCell>
                                        <TableCell>{room.name}</TableCell>
                                        <TableCell>{room.building || 'N/A'} / {room.floor || 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(room)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(room)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
             <RoomFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                room={editingRoom}
                onSave={handleSave}
                isSaving={isSaving}
            />
        </div>
    );
}
