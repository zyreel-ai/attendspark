'use client';
import { MessageSquare } from "lucide-react";

export default function ChatPage() {

  return (
    <div className="flex h-full flex-col items-center justify-center bg-muted/40">
        <div className="flex flex-col items-center gap-4 text-center">
             <MessageSquare className="h-16 w-16 text-muted-foreground" />
             <h3 className="text-2xl font-bold tracking-tight">Select a conversation</h3>
            <p className="text-sm text-muted-foreground">
                Choose from an existing conversation on the left to start chatting.
            </p>
        </div>
    </div>
  );
}
