'use client';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useState } from 'react';
import { ComposeMessageDialog } from '@/components/principal/ComposeMessageDialog';
import { Plus, Archive, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatRoom {
    id: string;
    name: string;
    lastMessage?: string;
    lastMessageAt?: { toDate: () => Date };
    type: 'direct' | 'group' | 'department' | 'role_broadcast' | 'system';
}

function RoomListSkeleton() {
    return (
        <div className="flex flex-col gap-2 p-2">
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                </div>
            ))}
        </div>
    )
}

function RoomListItem({ room }: { room: ChatRoom }) {
    const pathname = usePathname();
    const isActive = pathname.endsWith(`/chat/${room.id}`);

    return (
        <Link
            href={`/chat/${room.id}`}
            className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:bg-muted hover:text-primary',
                isActive && 'bg-muted text-primary'
            )}
        >
            <ChatAvatar room={room} />
            <div className="w-full overflow-hidden">
                <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm truncate text-foreground">{room.name}</p>
                    {room.lastMessageAt && (
                        <p className="text-xs text-muted-foreground">
                            {room.lastMessageAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    )}
                </div>
                <p className="text-xs truncate">{room.lastMessage || `New ${room.type} room created.`}</p>
            </div>
        </Link>
    );
}

export default function AdminChatCommandPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [isComposeOpen, setIsComposeOpen] = useState(false);

    // This is a broad query suitable for a principal/admin who can see all communications.
    // Security rules will ultimately enforce what is visible.
    const roomsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'rooms'), orderBy('lastMessageAt', 'desc'));
    }, [firestore]);

    const { data: rooms, isLoading, error } = useCollection<ChatRoom>(roomsQuery);
    const hasNoRooms = !isLoading && (rooms?.length === 0 || !!error);

    return (
        <>
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between p-4">
                        <div>
                            <CardTitle className="flex items-center gap-2"><MessageSquare /> Chat Command</CardTitle>
                        </div>
                         {user?.uid && (
                             <Button onClick={() => setIsComposeOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" /> Compose Message
                             </Button>
                         )}
                    </CardHeader>
                    <CardContent className="p-2">
                        {isLoading && <RoomListSkeleton />}
                        {hasNoRooms && (
                            <div className="text-center p-8 text-muted-foreground">
                                <Archive className="h-8 w-8 mx-auto mb-2" />
                                <p>No conversations found.</p>
                                <p className="text-xs mt-2">Start a new message to begin.</p>
                            </div>
                        )}
                        <div className="space-y-1">
                            {rooms?.map(room => <RoomListItem key={room.id} room={room} />)}
                        </div>
                    </CardContent>
                </Card>
            </main>
            <ComposeMessageDialog isOpen={isComposeOpen} onOpenChange={setIsComposeOpen} />
        </>
    );
}
