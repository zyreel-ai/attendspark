
'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { User } from '@/app/admin/users/page';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

interface UserProfileDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
}

const getInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

const DetailRow = ({ label, value }: { label: string; value?: string | number | string[] | null }) => {
    if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) {
        return null;
    }
    return (
        <div>
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            {Array.isArray(value) 
                ? <p className="text-base">{value.join(', ')}</p>
                : <p className="text-base">{value}</p>
            }
        </div>
    );
};

export function UserProfileDialog({ isOpen, onOpenChange, user }: UserProfileDialogProps) {
  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center items-center">
            <Avatar className="h-20 w-20 text-2xl">
                <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${user.name}`} alt={user.name} />
                <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <DialogTitle className="pt-2">{user.name}</DialogTitle>
            <DialogDescription>Role: {user.role.charAt(0).toUpperCase() + user.role.slice(1)}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-4">
            <h4 className="font-semibold text-lg border-b pb-2">Contact Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DetailRow label="Email Address" value={user.email} />
                <DetailRow label="Phone Number" value={user.phone} />
            </div>

            {user.role === 'student' && (
                <>
                    <h4 className="font-semibold text-lg border-b pb-2 mt-4">Academic Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <DetailRow label="Roll Number" value={user.rollNo} />
                        <DetailRow label="Department" value={user.department} />
                        <DetailRow label="Year" value={user.year} />
                        <DetailRow label="Section" value={user.section} />
                    </div>
                </>
            )}

            {user.role === 'faculty' && (
                 <>
                    <h4 className="font-semibold text-lg border-b pb-2 mt-4">Professional Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <DetailRow label="Department" value={user.department} />
                        <DetailRow label="Courses Handled" value={user.courses} />
                    </div>
                </>
            )}
             {user.role === 'admin' && (
                 <>
                    <h4 className="font-semibold text-lg border-b pb-2 mt-4">Administrative Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <DetailRow label="Department" value={user.department} />
                        <DetailRow label="Designation" value={user.designation} />
                    </div>
                </>
            )}

        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
