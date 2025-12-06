'use client';
import { useState, useMemo, useEffect } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, Send, Paperclip, Users, User, School, Briefcase, Landmark } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ComposeMessageDialog } from '@/components/principal/ComposeMessageDialog';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { serverTimestamp } from 'firebase/firestore';

interface ChatRoom {
    id: string;
    name: string;
    type: 'direct' | 'group' | 'department' | 'role_broadcast' | 'system';
    lastMessage?: string;
    lastMessageAt?: { toDate: () => Date };
    unreadCount?: number;
}

interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    createdAt?: { toDate: () => Date };
    senderRole?: 'student' | 'faculty' | 'admin';
}

const getInitials = (name: string) => {
    if (!name) return '??';
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2).toUpperCase();
};

const RoomListItem = ({ room, onSelect, isActive }: { room: ChatRoom; onSelect: (id: string) => void; isActive: boolean }) => {
    const iconMap = {
        direct: <User className="h-5 w-5" />,
        group: <Users className="h-5 w-5" />,
        department: <School className="h-5 w-5" />,
        role_broadcast: <Briefcase className="h-5 w-5" />,
        system: <Landmark className="h-5 w-5" />,
    };

    return (
        <button
            onClick={() => onSelect(room.id)}
            className={cn(
                'flex items-center gap-3 w-full p-2 text-left rounded-lg transition-colors',
                isActive ? 'bg-muted' : 'hover:bg-muted/50'
            )}
        >
            <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-muted-foreground/20">{iconMap[room.type]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center">
                    <p className="font-semibold truncate">{room.name}</p>
                    {room.lastMessageAt && <p className="text-xs text-muted-foreground">{room.lastMessageAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>}
                </div>
                <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground truncate">{room.lastMessage || `New ${room.type} room.`}</p>
                    {room.unreadCount && room.unreadCount > 0 ? <Badge className="h-5">{room.unreadCount}</Badge> : null}
                </div>
            </div>
        </button>
    );
};

const MessageBubble = ({ message }: { message: ChatMessage }) => {
    const roleColors: Record<string, string> = {
        admin: 'text-purple-600',
        faculty: 'text-green-600',
        student: 'text-blue-600',
    };
    return (
        <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50">
             <Avatar className="h-10 w-10">
                <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${message.senderName}`} />
                <AvatarFallback>{getInitials(message.senderName)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <div className="flex items-center gap-2">
                    <span className="font-semibold">{message.senderName}</span>
                    {message.senderRole && <Badge variant="outline" className={cn('capitalize', roleColors[message.senderRole])}>{message.senderRole}</Badge>}
                    <span className="text-xs text-muted-foreground">{message.createdAt?.toDate().toLocaleTimeString()}</span>
                </div>
                <p className="text-sm">{message.text}</p>
            </div>
        </div>
    )
}

export default function DeanChatPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
    const [isComposeOpen, setIsComposeOpen] = useState(false);
    const [newMessage, setNewMessage] = useState('');

    const roomsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms'), orderBy('lastMessageAt', 'desc')) : null, [firestore]);
    const { data: rooms, isLoading: roomsLoading, error } = useCollection<ChatRoom>(roomsQuery);

    const messagesQuery = useMemoFirebase(() => {
        if (!firestore || !selectedRoomId) return null;
        return query(collection(firestore, 'rooms', selectedRoomId, 'messages'), orderBy('createdAt', 'asc'));
    }, [firestore, selectedRoomId]);
    const { data: messages, isLoading: messagesLoading } = useCollection<ChatMessage>(messagesQuery);
    
    useEffect(() => {
        if (!selectedRoomId && rooms && rooms.length > 0) {
            setSelectedRoomId(rooms[0].id);
        }
    }, [rooms, selectedRoomId]);

    const categorizedRooms = useMemo(() => {
        if (!rooms) return {};
        return rooms.reduce((acc, room) => {
            let category = 'Other';
            if (['department', 'role_broadcast'].includes(room.type)) category = 'Official Channels';
            else if (room.type === 'direct') category = 'Direct Messages';
            else if (room.type === 'system') category = 'System Alerts';

            if (!acc[category]) acc[category] = [];
            acc[category].push(room);
            return acc;
        }, {} as Record<string, ChatRoom[]>);
    }, [rooms]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firestore || !user || !selectedRoomId || !newMessage.trim()) return;

        const messagesCollection = collection(firestore, 'rooms', selectedRoomId, 'messages');
        
        try {
            await addDocumentNonBlocking(messagesCollection, {
                senderId: user.uid,
                senderName: user.displayName || 'Dean',
                senderRole: 'admin',
                text: newMessage.trim(),
                createdAt: serverTimestamp(),
            });
            setNewMessage('');
        } catch (error) {
            console.error("Error sending message:", error);
            toast.error("Failed to send message.");
        }
    };

    return (
        <main className="flex flex-1 flex-col p-4 md:p-6 animate-fadeIn">
             <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-6 h-[calc(100vh-100px)]">
                <Card className="flex flex-col">
                    <CardHeader className="p-4">
                        <div className="flex items-center justify-between">
                            <CardTitle>Conversations</CardTitle>
                            <Button onClick={() => setIsComposeOpen(true)}>New Message</Button>
                        </div>
                        <div className="relative mt-2">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Search chats..." className="pl-8" />
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto p-2 space-y-4">
                        {roomsLoading ? (
                            <div className="space-y-2">{Array.from({length: 8}).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
                        ) : error ? (
                             <div className="text-center p-8 text-muted-foreground">You do not have permission to view all rooms.</div>
                        ) : Object.keys(categorizedRooms).length === 0 ? (
                             <div className="text-center p-8 text-muted-foreground">No conversations yet.</div>
                        ) : Object.entries(categorizedRooms).map(([category, roomList]) => (
                            <div key={category}>
                                <h3 className="text-xs font-semibold uppercase text-muted-foreground px-2 mb-1">{category}</h3>
                                {roomList.map(room => (
                                    <RoomListItem key={room.id} room={room} onSelect={setSelectedRoomId} isActive={selectedRoomId === room.id} />
                                ))}
                            </div>
                        ))}
                    </CardContent>
                </Card>
                 <Card className="flex flex-col h-full">
                     <CardHeader className="p-4 border-b">
                         <CardTitle>{rooms?.find(r => r.id === selectedRoomId)?.name || 'Select a Chat'}</CardTitle>
                     </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto p-2">
                        {messagesLoading && <div className="space-y-4 p-4">{Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>}
                        {messages?.map(msg => <MessageBubble key={msg.id} message={msg} />)}
                         {!messagesLoading && messages?.length === 0 && <div className="text-center text-muted-foreground p-16">No messages yet.</div>}
                    </CardContent>
                    <CardContent className="p-4 border-t">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" type="button"><Paperclip className="h-5 w-5" /></Button>
                            <Input 
                                autoComplete="off" 
                                placeholder="Type a message..." 
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                            />
                            <Button type="submit" disabled={!newMessage.trim()}><Send className="h-5 w-5" /></Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <ComposeMessageDialog isOpen={isComposeOpen} onOpenChange={setIsComposeOpen} />
        </main>
    );
}
