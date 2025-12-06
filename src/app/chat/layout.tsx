'use client';

import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { Badge } from '@/components/ui/badge';
import { Archive, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';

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
    const isActive = pathname === `/chat/${room.id}`;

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
            {/* Unread badge can be added here */}
        </Link>
    );
}

export default function ChatLayout({ children }: { children: React.ReactNode }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const pathname = usePathname();

    // In a real app, this query would be more sophisticated, likely checking a 'members' subcollection.
    // For this demo, we assume a simplified model where a user has a list of room IDs.
    // This query fetches rooms where the current user is a member.
    const roomsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        // This is a placeholder for a more complex membership query. A real implementation might
        // query a user's profile for a list of room IDs. For now, we fetch a few public rooms.
        return query(collection(firestore, 'rooms'), where('type', 'in', ['department', 'system']));
    }, [firestore, user]);

    const { data: rooms, isLoading } = useCollection<ChatRoom>(roomsQuery);

    const isChatSelected = pathname.includes('/chat/') && pathname.split('/').length > 2;

    return (
        <div className="grid h-screen w-full md:grid-cols-[280px_1fr]">
            <div className={cn(
                "hidden border-r bg-muted/40 md:flex flex-col",
                isChatSelected && "md:hidden" // Hide sidebar on mobile when a chat is selected
            )}>
                 <Card className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between p-4">
                        <h2 className="text-lg font-semibold">Conversations</h2>
                         <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Plus className="h-4 w-4" />
                         </Button>
                    </CardHeader>
                </Card>
                 <nav className="flex-1 overflow-y-auto p-2">
                    {isLoading ? <RoomListSkeleton /> : (
                        rooms?.map(room => <RoomListItem key={room.id} room={room} />)
                    )}
                    {!isLoading && rooms?.length === 0 && (
                        <div className="text-center p-8 text-muted-foreground">
                             <Archive className="h-8 w-8 mx-auto mb-2" />
                            <p>No conversations yet.</p>
                        </div>
                    )}
                </nav>
            </div>
            <div className={cn(
                "flex-col",
                isChatSelected ? "flex" : "hidden md:flex"
            )}>
                {children}
            </div>
        </div>
    );
}
