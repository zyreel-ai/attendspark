'use client';
import { useState, useEffect } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { User } from '@/app/admin/users/page';
import { toast } from 'sonner';

export interface NewUserPayload extends Partial<User> {
  password?: string;
  studentID?: string;
  facultyID?: string;
  adminID?: string;
}

interface UserFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSave: (payload: NewUserPayload) => void;
}

export function UserFormDialog({ isOpen, onOpenChange, user, onSave }: UserFormDialogProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'faculty' | 'admin' | ''>('');
  const [roleSpecificId, setRoleSpecificId] = useState('');

  const isEditing = !!user;

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setRoleSpecificId(''); // Editing doesn't require changing IDs.
    } else if (isOpen && !user) {
      // Reset for new user
      setName('');
      setEmail('');
      setPassword('');
      setRole('');
      setRoleSpecificId('');
    }
  }, [isOpen, user]);

  const getRoleSpecificIdLabel = () => {
    switch (role) {
      case 'student': return 'Student ID';
      case 'faculty': return 'Faculty ID';
      case 'admin': return 'Admin ID';
      default: return '';
    }
  }

  const handleSaveClick = () => {
     if (!name || !role) {
        toast.error("Name and role are required.");
        return;
    }
    
    const payload: NewUserPayload = {
      name,
      role: role as User['role'],
    };

    if (isEditing) {
        payload.id = user.id;
        payload.email = user.email;
    } else {
        if (!email || !password) {
            toast.error("Email and password are required for new users.");
            return;
        }
        if (!roleSpecificId) {
            toast.error(`${getRoleSpecificIdLabel()} is required for new users.`);
            return;
        }
        payload.email = email;
        payload.password = password;
        if (role === 'student') payload.studentID = roleSpecificId;
        if (role === 'faculty') payload.facultyID = roleSpecificId;
        if (role === 'admin') payload.adminID = roleSpecificId;
    }
    
    onSave(payload);
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the user's details below." : "Enter details for the new user."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">Name</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">Email</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="col-span-3" disabled={isEditing} />
          </div>
           {!isEditing && (
            <>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="password" className="text-right">Password</Label>
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="col-span-3" />
                </div>
            </>
           )}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="role" className="text-right">Role</Label>
            <Select onValueChange={(value) => setRole(value as User['role'])} value={role}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="faculty">Faculty</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
           {!isEditing && role && (
                <div className="grid grid-cols-4 items-center gap-4 animate-fadeIn">
                    <Label htmlFor="roleId" className="text-right">{getRoleSpecificIdLabel()}</Label>
                    <Input id="roleId" value={roleSpecificId} onChange={e => setRoleSpecificId(e.target.value)} className="col-span-3" placeholder={`Enter ${getRoleSpecificIdLabel()}`} />
                </div>
            )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleSaveClick}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
