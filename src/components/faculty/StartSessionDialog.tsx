'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
}

interface StartSessionDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  classData: Class | null;
}

export function StartSessionDialog({ 
    isOpen, 
    onOpenChange, 
    classData, 
}: StartSessionDialogProps) {
  const router = useRouter();
  const [duration, setDuration] = useState(15);
  const [isStarting, setIsStarting] = useState(false);

  if (!classData) return null;

  const handleStartSession = () => {
    setIsStarting(true);
    const params = new URLSearchParams({
        classId: classData.id,
        subject: classData.subject,
        courseCode: classData.courseCode,
        duration: String(duration),
    });
    router.push(`/faculty/attendance?${params.toString()}`);
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start Secure Session</DialogTitle>
          <DialogDescription>
            Configure and start a new attendance session for {classData.subject} ({classData.courseCode}).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
           <div className="space-y-2">
                <Label htmlFor="duration">Session Duration (minutes)</Label>
                <Input 
                    id="duration"
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value, 10) || 1)}
                    min="1"
                    max="60"
                    className="w-full text-center"
                />
            </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel} disabled={isStarting}>Cancel</Button>
          <Button onClick={handleStartSession} disabled={isStarting}>
            {isStarting ? 'Starting...' : 'Start Live Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
