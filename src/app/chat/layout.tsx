'use client';

import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { Badge } from '@/components/ui/badge';
import { Archive, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useState, useEffect } from 'react';
import { ComposeMessageDialog } from '@/components/principal/ComposeMessageDialog';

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
        </Link>
    );
}

export default function ChatLayout({ children }: { children: React.ReactNode }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const pathname = usePathname();
    const [isComposeOpen, setIsComposeOpen] = useState(false);
    const [rooms, setRooms] = useState<ChatRoom[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!firestore || !user) return;

        const fetchRooms = async () => {
            setIsLoading(true);
            try {
                // Since Firestore doesn't support querying based on subcollection existence directly in rules,
                // we first fetch the user's memberships, then fetch the room documents.
                // This is a common pattern for many-to-many relationships.
                const memberQuery = query(collection(firestore, 'rooms'), where('memberIds', 'array-contains', user.uid), orderBy('lastMessageAt', 'desc'));
                const querySnapshot = await getDocs(memberQuery);
                const userRooms = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatRoom));
                setRooms(userRooms);
            } catch (error) {
                console.error("Error fetching chat rooms:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchRooms();
    }, [firestore, user]);


    const isChatSelected = pathname.includes('/chat/') && pathname.split('/').length > 2;
    
    const hasNoRooms = !isLoading && rooms.length === 0;

    return (
        <>
        <div className="grid h-screen w-full md:grid-cols-[280px_1fr]">
            <div className={cn(
                "hidden border-r bg-background md:flex flex-col",
                isChatSelected && "md:hidden" // Hide sidebar on mobile when a chat is selected
            )}>
                 <Card className="rounded-none border-x-0 border-t-0">
                    <CardHeader className="flex flex-row items-center justify-between p-4">
                        <h2 className="text-lg font-semibold">Conversations</h2>
                         {user?.uid && ( 
                             <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsComposeOpen(true)}>
                                <Plus className="h-4 w-4" />
                             </Button>
                         )}
                    </CardHeader>
                </Card>
                 <nav className="flex-1 overflow-y-auto p-2">
                    {isLoading ? <RoomListSkeleton /> : null}
                    {hasNoRooms ? (
                        <div className="text-center p-8 text-muted-foreground">
                             <Archive className="h-8 w-8 mx-auto mb-2" />
                            <p>No conversations found.</p>
                             <p className="text-xs mt-2">Start a new message to begin.</p>
                        </div>
                    ) : (
                        rooms?.map(room => <RoomListItem key={room.id} room={room} />)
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
        <ComposeMessageDialog isOpen={isComposeOpen} onOpenChange={setIsComposeOpen} />
        </>
    );
}
