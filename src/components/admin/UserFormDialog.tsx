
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

export interface NewUserPayload {
  id: string; // The unique role-specific ID (studentId, facultyId, etc.)
  name: string;
  email: string;
  role: 'student' | 'faculty' | 'admin';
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
  const [role, setRole] = useState<'student' | 'faculty' | 'admin' | ''>('');
  const [roleId, setRoleId] = useState('');

  const isEditing = !!user;

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      // For editing, the ID is fixed and is the main document ID.
      setRoleId(user.id);
    } else if (isOpen) {
      // Reset for new user
      setName('');
      setEmail('');
      setRole('');
      setRoleId('');
    }
  }, [isOpen, user]);

  const handleSaveClick = () => {
    if (!name || !role || !email) {
        toast.error("Name, email, and role are required.");
        return;
    }
    if (!roleId && !isEditing) {
        toast.error("A unique ID for the new user is required.");
        return;
    }
    
    const payload: NewUserPayload = {
      id: isEditing ? user.id : roleId, // Use existing ID if editing, new one if creating
      name,
      email,
      role: role as User['role'],
    };
    
    onSave(payload);
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  const getRoleIdLabel = () => {
      switch (role) {
          case 'student': return 'Student ID *';
          case 'faculty': return 'Faculty ID *';
          case 'admin': return 'Admin ID *';
          default: return 'Unique User ID *';
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the user's details below. Role, email and ID cannot be changed." : "Enter details for the new user."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address *</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} disabled={isEditing} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Select onValueChange={(value) => setRole(value as User['role'])} value={role} disabled={isEditing}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="faculty">Faculty</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="roleId">{getRoleIdLabel()}</Label>
                <Input id="roleId" value={roleId} onChange={e => setRoleId(e.target.value)} disabled={isEditing} placeholder={!role ? "Select role first" : "Enter unique ID"}/>
            </div>
          </div>
           <p className="text-xs text-muted-foreground pt-2">For new users, the Unique ID will be used to create the account. This cannot be changed later.</p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleSaveClick}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
