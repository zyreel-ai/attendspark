'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { useCollection, useDoc, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Send, Paperclip } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { cn } from '@/lib/utils';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import Link from 'next/link';

interface ChatRoom {
    id: string;
    name: string;
    type: string;
}

interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    createdAt?: { toDate: () => Date };
}

function MessageBubble({ message, isOwnMessage }: { message: ChatMessage; isOwnMessage: boolean }) {
    return (
        <div className={cn("flex items-end gap-2", isOwnMessage ? "justify-end" : "justify-start")}>
            <div className={cn(
                "max-w-xs md:max-w-md rounded-lg p-3",
                isOwnMessage ? "bg-primary text-primary-foreground" : "bg-muted"
            )}>
                {!isOwnMessage && <p className="text-xs font-semibold mb-1">{message.senderName}</p>}
                <p className="text-sm">{message.text}</p>
                {message.createdAt && <p className="text-xs mt-1 text-right opacity-70">{message.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>}
            </div>
        </div>
    );
}

export default function ChatRoomPage({ params }: { params: { roomId: string } }) {
    const { roomId } = params;
    const firestore = useFirestore();
    const { user } = useUser();
    const [newMessage, setNewMessage] = useState('');
    const scrollAreaRef = useRef<HTMLDivElement>(null);

    const roomDocRef = useMemoFirebase(() => firestore ? doc(firestore, 'rooms', roomId) : null, [firestore, roomId]);
    const { data: room, isLoading: isRoomLoading } = useDoc<ChatRoom>(roomDocRef);

    const messagesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'rooms', roomId, 'messages'), orderBy('createdAt', 'asc'));
    }, [firestore, roomId]);

    const { data: messages, isLoading: areMessagesLoading } = useCollection<ChatMessage>(messagesQuery);

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firestore || !user || !newMessage.trim()) return;

        const messagesCollection = collection(firestore, 'rooms', roomId, 'messages');
        
        try {
            await addDocumentNonBlocking(messagesCollection, {
                senderId: user.uid,
                senderName: user.displayName || 'User',
                text: newMessage.trim(),
                createdAt: serverTimestamp(),
            });
            setNewMessage('');
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };
    
    const isLoading = isRoomLoading || areMessagesLoading;

    return (
        <div className="flex h-screen flex-col">
            <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4">
                <Link href="/chat" className="md:hidden">
                    <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
                </Link>
                {isLoading ? (
                    <>
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <Skeleton className="h-6 w-32" />
                    </>
                ) : room ? (
                    <>
                        <ChatAvatar room={room} />
                        <h2 className="text-lg font-semibold">{room.name}</h2>
                    </>
                ) : null}
            </header>
            <main ref={scrollAreaRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {isLoading ? (
                    <div className="space-y-4">
                         <Skeleton className="h-16 w-3/4" />
                         <Skeleton className="h-20 w-1/2 self-end" />
                         <Skeleton className="h-12 w-2/3" />
                    </div>
                ) : messages && messages.length > 0 ? (
                    messages.map(msg => (
                        <MessageBubble key={msg.id} message={msg} isOwnMessage={msg.senderId === user?.uid} />
                    ))
                ) : (
                    <div className="text-center text-muted-foreground pt-16">No messages in this room yet.</div>
                )}
            </main>
            <footer className="border-t p-2 md:p-4">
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
            </footer>
        </div>
    );
}
