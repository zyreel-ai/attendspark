
'use client';
import { useState } from 'react';
import { useFirestore, useUser, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, setDoc, doc } from 'firebase/firestore';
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

interface MessageDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  recipientId: string;
  recipientName: string;
}

export function MessageDialog({ isOpen, onOpenChange, recipientId, recipientName }: MessageDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async () => {
    if (!firestore || !user) {
      toast.error('Authentication error. Cannot send message.');
      return;
    }
    if (!message.trim()) {
      toast.error('Message cannot be empty.');
      return;
    }
    
    setIsSending(true);
    try {
      // For direct messages, we can create a deterministic room ID
      const members = [user.uid, recipientId].sort();
      const roomId = `direct_${members[0]}_${members[1]}`;
      const roomRef = doc(firestore, 'rooms', roomId);

      // Create room if it doesn't exist
      await setDoc(roomRef, {
        name: `Direct: ${user.displayName} & ${recipientName}`,
        type: 'direct',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        lastMessage: message.trim(),
        lastMessageAt: serverTimestamp(),
      }, { merge: true });

      const messagesCollection = collection(firestore, 'rooms', roomId, 'messages');
      await addDocumentNonBlocking(messagesCollection, {
        senderId: user.uid,
        senderName: user.displayName || 'Principal',
        text: message.trim(),
        createdAt: serverTimestamp(),
      });

      toast.success(`Message sent to ${recipientName}.`);
      setMessage('');
      onOpenChange(false);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSending && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Message to {recipientName}</DialogTitle>
          <DialogDescription>
            This will start a new direct conversation if one doesn't already exist.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-2">
          <Label htmlFor="message-text">Your Message</Label>
          <Textarea
            id="message-text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Type your message to ${recipientName} here...`}
            className="min-h-[120px]"
            disabled={isSending}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSending}>
            Cancel
          </Button>
          <Button onClick={handleSendMessage} disabled={isSending || !message.trim()}>
            {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Send Message
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
