'use client';
import { useState, useMemo } from 'react';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, doc, setDoc, query, where } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectLabel, SelectItem } from '../ui/select';

interface ComposeMessageDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

interface UserProfile {
    id: string;
    name: string;
    department?: string;
    designation?: string;
}

export function ComposeMessageDialog({ isOpen, onOpenChange }: ComposeMessageDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('');
  const [isSending, setIsSending] = useState(false);

  const facultyQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty')) : null, [firestore]);
  const { data: faculty, isLoading: facultyLoading } = useCollection<UserProfile>(facultyQuery);

  const adminsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'admin')) : null, [firestore]);
  const { data: admins, isLoading: adminsLoading } = useCollection<UserProfile>(adminsQuery);
  
  const handleSendMessage = async () => {
    if (!firestore || !user || !target || !message.trim()) {
      toast.error('Please select a recipient and enter a message.');
      return;
    }
    
    setIsSending(true);

    // Target format: "type:id:name"
    const [type, id, name] = target.split(':');

    try {
        let roomId: string;
        let roomName: string;
        let roomType: string;

        if (type === 'user') {
            const members = [user.uid, id].sort();
            roomId = `direct_${members[0]}_${members[1]}`;
            roomName = `Direct: ${user.displayName} & ${name}`;
            roomType = 'direct';
        } else {
            roomId = `role_${id}`;
            roomName = name;
            roomType = 'role_broadcast';
        }

        const roomRef = doc(firestore, 'rooms', roomId);
        await setDoc(roomRef, {
            name: roomName,
            type: roomType,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            lastMessage: message.trim(),
            lastMessageAt: serverTimestamp(),
        }, { merge: true });

        const messagesCollection = collection(firestore, 'rooms', roomId, 'messages');
        await addDocumentNonBlocking(messagesCollection, {
            senderId: user.uid,
            senderName: user.displayName || 'Principal',
            senderRole: 'admin',
            text: message.trim(),
            createdAt: serverTimestamp(),
        });

        toast.success(`Message sent to ${name}.`);
        setMessage('');
        setTarget('');
        onOpenChange(false);
    } catch (error) {
        console.error('Error sending message:', error);
        toast.error('Failed to send message.');
    } finally {
        setIsSending(false);
    }
  };

  const isLoading = facultyLoading || adminsLoading;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSending && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Compose New Message</DialogTitle>
          <DialogDescription>
            Send a broadcast to a role or a direct message to an individual.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
            <div className="space-y-2">
                <Label htmlFor="recipient">Recipient</Label>
                <Select value={target} onValueChange={setTarget} disabled={isSending || isLoading}>
                    <SelectTrigger id="recipient">
                        <SelectValue placeholder="Select a recipient..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectLabel>Broadcast to Roles</SelectLabel>
                            <SelectItem value="role:all_hods:All HODs">All HODs</SelectItem>
                            <SelectItem value="role:all_faculty:All Faculty">All Faculty</SelectItem>
                            <SelectItem value="role:all_students:All Students">All Students</SelectItem>
                        </SelectGroup>
                         <SelectGroup>
                            <SelectLabel>Direct Message (Admins)</SelectLabel>
                            {admins?.filter(a => a.id !== user?.uid).map(a => <SelectItem key={a.id} value={`user:${a.id}:${a.name}`}>{a.name} ({a.designation})</SelectItem>)}
                        </SelectGroup>
                         <SelectGroup>
                            <SelectLabel>Direct Message (Faculty)</SelectLabel>
                            {faculty?.map(f => <SelectItem key={f.id} value={`user:${f.id}:${f.name}`}>{f.name}</SelectItem>)}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="message-text">Message</Label>
                <Textarea
                    id="message-text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message here..."
                    className="min-h-[120px]"
                    disabled={isSending}
                />
            </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSending}>
            Cancel
          </Button>
          <Button onClick={handleSendMessage} disabled={isSending || !message.trim() || !target}>
            {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
