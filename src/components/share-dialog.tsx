"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Share2, Copy, Check } from "lucide-react";
import React, { useState } from "react";

const ShareIcon = ({ children }: { children: React.ReactNode }) => (
    <div className="h-12 w-12 rounded-full border flex items-center justify-center hover:bg-accent/20 cursor-pointer transition-colors">
        {children}
    </div>
);


export function ShareDialog({ noteId, children }: { noteId: string, children: React.ReactNode }) {
    const [hasCopied, setHasCopied] = useState(false);
    const { toast } = useToast();
    // This check is necessary to prevent errors during server-side rendering
    const shareLink = typeof window !== 'undefined' ? `${window.location.origin}/notes/${noteId}` : '';


    const copyToClipboard = () => {
        navigator.clipboard.writeText(shareLink).then(() => {
            setHasCopied(true);
            toast({ title: "Copied!", description: "Link copied to clipboard." });
            setTimeout(() => setHasCopied(false), 2000);
        });
    };

    const WhatsAppIcon = () => (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 fill-current">
        <path d="M17.472 14.382c-.297-.149-.758-.375-1.03-.464-.272-.09-.47-.149-.669.149-.198.297-.758.944-.927 1.141-.17.198-.339.223-.616.074-.277-.149-1.18-1.39-2.066-2.615-.688-.944-.99-1.29.31-2.24-.149-.223-.149-.374-.149-.598-.272-.09-.669-.149-.669-.149s-.521 0-.758.149c-.237.149-.47.297-.47.598s-.223 1.342.339 2.836c.562 1.494 1.58 2.836 3.439 3.439.47.149.887.223 1.342.223.598 0 1.168-.149 1.58-.223.412-.074.758-.297.927-.598.17-.297.17-.598.17-.598s-.17-.149-.339-.297z"/>
      </svg>
    )

    const TelegramIcon = () => (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 fill-current">
        <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm-2.001 16.5c-.387 0-.416-.172-.593-.619l-1.037-3.436-2.585-.85c-.687-.225-.687-.675 0-.85l6.57-2.553c.563-.213 1.05.14 1.25.75l1.625 5.563c.2.612-.175.75-.75.75l-4.48.003z"/>
      </svg>
    )

    const EmailIcon = () => (
       <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 fill-current">
        <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm6.364 8.636l-3.364 3.364-3 3-3-3-3.364-3.364.707-.707 2.657 2.657v-4.586h1v4.586l2.657-2.657.707.707z"/>
       </svg>
    )

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children || <Button variant="outline"><Share2 className="mr-2 h-4 w-4" /> Share</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share Note</DialogTitle>
          <DialogDescription>
            Anyone with this link can view this note.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2">
          <div className="grid flex-1 gap-2">
            <Label htmlFor="link" className="sr-only">
              Link
            </Label>
            <Input id="link" defaultValue={shareLink} readOnly />
          </div>
          <Button type="button" size="sm" className="px-3" onClick={copyToClipboard}>
            <span className="sr-only">Copy</span>
            {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        <div className="flex justify-around pt-4">
            <a href={`https://wa.me/?text=Check%20out%20this%20note%3A%20${shareLink}`} target="_blank" rel="noopener noreferrer"><ShareIcon><WhatsAppIcon /></ShareIcon></a>
            <a href={`https://t.me/share/url?url=${shareLink}&text=Check%20out%20this%20note!`} target="_blank" rel="noopener noreferrer"><ShareIcon><TelegramIcon /></ShareIcon></a>
            <a href={`mailto:?subject=Note from NoteShare&body=Check out this note: ${shareLink}`}><ShareIcon><EmailIcon /></ShareIcon></a>
        </div>
      </DialogContent>
    </Dialog>
  );
}