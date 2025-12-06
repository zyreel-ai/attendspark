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
import { Loader2 } from 'lucide-react';

export interface NewUserPayload {
  name: string;
  email: string;
  phone?: string;
  role: 'student' | 'faculty' | 'admin';
  roleId: string;
  password?: string;
  department: string;
  year?: string;
  section?: string;
  designation?: string;
}

interface UserFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSave: (payload: NewUserPayload) => void;
  isSaving: boolean;
}

export function UserFormDialog({ isOpen, onOpenChange, user, onSave, isSaving }: UserFormDialogProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'student' | 'faculty' | 'admin' | ''>('');
  const [roleId, setRoleId] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [designation, setDesignation] = useState('');

  const isEditing = !!user;
  
  const resetForm = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setRole(user?.role || '');
    setRoleId(user?.rollNo || user?.id || '');
    setDepartment(user?.department || '');
    setYear(user?.year || '');
    setSection(user?.section || '');
    setDesignation(user?.designation || '');
    setPassword('');
  }

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user]);

  const handleSaveClick = () => {
    if (!name || !role || !department) {
        toast.error("Name, Role, and Department are required fields.");
        return;
    }
    if (!isEditing && (!email || !password)) {
        toast.error("Email and a temporary password are required for new users.");
        return;
    }
     if (role === 'student' && (!year || !section)) {
        toast.error("Year and Section are required for students.");
        return;
    }
    
    const payload: NewUserPayload = {
      name,
      email,
      phone,
      role: role as User['role'],
      roleId: roleId || email, // Fallback for roleId
      password: password || undefined,
      department,
      year: role === 'student' ? year : undefined,
      section: role === 'student' ? section.toUpperCase() : undefined,
      designation: role === 'admin' ? designation : undefined,
    };
    
    onSave(payload);
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  const getRoleIdLabel = () => {
      switch (role) {
          case 'student': return 'Roll Number *';
          case 'faculty': return 'Faculty ID';
          case 'admin': return 'Admin ID';
          default: return 'Unique ID';
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the user's details below." : "Enter details for the new user."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} disabled={isSaving}/>
          </div>
           <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} disabled={isEditing || isSaving} />
            </div>
             <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91..." disabled={isSaving} />
            </div>
           </div>
           {!isEditing && (
                <div className="space-y-2">
                    <Label htmlFor="password">Temporary Password *</Label>
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Set an initial password" disabled={isSaving}/>
                </div>
            )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Select onValueChange={(value) => setRole(value as User['role'])} value={role} disabled={isEditing || isSaving}>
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
                <Input id="roleId" value={roleId} onChange={e => setRoleId(e.target.value)} placeholder={!role ? "Select role first" : "Enter unique ID"} disabled={isSaving}/>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="department">Department *</Label>
            <Input id="department" value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g. Computer Science" disabled={isSaving} />
          </div>
          {role === 'student' && (
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="year">Year *</Label>
                  <Input id="year" value={year} onChange={e => setYear(e.target.value)} placeholder="e.g. 3rd" disabled={isSaving} />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="section">Section *</Label>
                  <Input id="section" value={section} onChange={e => setSection(e.target.value)} placeholder="e.g. A" disabled={isSaving} />
                </div>
             </div>
          )}
          {role === 'admin' && (
              <div className="space-y-2">
                  <Label htmlFor="designation">Designation</Label>
                   <Select value={designation} onValueChange={setDesignation} disabled={isSaving}>
                      <SelectTrigger id="designation"><SelectValue placeholder="Select Designation" /></SelectTrigger>
                      <SelectContent>
                          <SelectItem value="Principal">Principal</SelectItem>
                          <SelectItem value="Dean">Dean</SelectItem>
                          <SelectItem value="HOD">HOD (Head of Department)</SelectItem>
                          <SelectItem value="Accounts Clerk">Accounts Clerk</SelectItem>
                          <SelectItem value="Managing Director">Managing Director</SelectItem>
                           <SelectItem value="Admin">Generic Admin</SelectItem>
                      </SelectContent>
                  </Select>
              </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel} disabled={isSaving}>Cancel</Button>
          <Button onClick={handleSaveClick} disabled={isSaving}>
            {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
