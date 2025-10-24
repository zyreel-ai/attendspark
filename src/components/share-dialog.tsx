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
import { ShareSquare, Copy, Check } from "lucide-react";
import React, { useState } from "react";

const ShareIcon = ({ children }: { children: React.ReactNode }) => (
    <div className="h-14 w-14 rounded-full border flex items-center justify-center hover:bg-accent/20 cursor-pointer transition-all transform hover:scale-110">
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
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 fill-[#25D366]">
        <path d="M12.04 2.016c-5.52 0-9.98 4.47-9.98 9.98 0 1.76.46 3.42 1.29 4.86L2 22l5.25-1.38c1.37.76 2.94 1.21 4.59 1.21h.1c5.52 0 9.98-4.47 9.98-9.98 0-5.52-4.47-9.98-9.98-9.98zm0 0" />
        <path fill="#FFF" d="M17.47 14.38c-.3-.15-.76-.37-1.03-.46-.27-.09-.47-.15-.67.15-.2.3-.76.94-.93 1.14-.17.2-.34.22-.61.07-.28-.15-1.18-1.39-2.07-2.61-.69-.95-.99-1.3.31-2.24-.15-.22-.15-.37-.15-.6s-.27-.09-.67-.15-.52 0-.76.15c-.23.15-.47.3-.47.6s-.22 1.34.34 2.84c.56 1.49 1.58 2.84 3.44 3.44.47.15.88.22 1.34.22.6 0 1.17-.15 1.58-.22.41-.07.76-.3.93-.6.17-.3.17-.6.17-.6s-.17-.15-.34-.3zm0 0" />
      </svg>
    )

    const TelegramIcon = () => (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 fill-[#229ED9]">
        <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm-2.001 16.5c-.387 0-.416-.172-.593-.619l-1.037-3.436-2.585-.85c-.687-.225-.687-.675 0-.85l6.57-2.553c.563-.213 1.05.14 1.25.75l1.625 5.563c.2.612-.175.75-.75.75l-4.48.003z"/>
      </svg>
    )

    const EmailIcon = () => (
       <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 fill-current text-muted-foreground">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-4-9h8v2H8v-2zm0-3h8v2H8V8zm0 6h4v2H8v-2z"/>
       </svg>
    )

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children || <Button variant="outline"><ShareSquare className="mr-2 h-4 w-4" /> Share</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">Share Note</DialogTitle>
          <DialogDescription className="text-center">
            Anyone with this link can view this note.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2 pt-4">
          <div className="grid flex-1 gap-2">
            <Label htmlFor="link" className="sr-only">
              Link
            </Label>
            <Input id="link" defaultValue={shareLink} readOnly className="h-10 text-base"/>
          </div>
          <Button type="button" size="lg" className="px-4 h-10" onClick={copyToClipboard}>
            <span className="sr-only">Copy</span>
            {hasCopied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          </Button>
        </div>
        <div className="flex justify-around pt-6">
            <a href={`https://wa.me/?text=Check%20out%20this%20note%3A%20${encodeURIComponent(shareLink)}`} target="_blank" rel="noopener noreferrer"><ShareIcon><WhatsAppIcon /></ShareIcon></a>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(shareLink)}&text=Check%20out%20this%20note!`} target="_blank" rel="noopener noreferrer"><ShareIcon><TelegramIcon /></ShareIcon></a>
            <a href={`mailto:?subject=Note from students notes&body=Check out this note: ${encodeURIComponent(shareLink)}`}><ShareIcon><EmailIcon /></ShareIcon></a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
