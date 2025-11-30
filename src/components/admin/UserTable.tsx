
'use client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, View } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { User } from '@/app/admin/users/page';

interface UserTableProps {
  users: User[];
  onView: (user: User) => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

export function UserTable({ users, onView, onEdit, onDelete }: UserTableProps) {
  const roleColors: Record<User['role'], string> = {
    admin: 'bg-purple-100 text-purple-800 border-purple-200',
    faculty: 'bg-green-100 text-green-800 border-green-200',
    student: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  if (!users || users.length === 0) {
    return <p className="text-center text-muted-foreground py-8">No users found.</p>
  }

  return (
    <div className="border rounded-md overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="hidden md:table-cell">Email</TableHead>
            <TableHead className="hidden sm:table-cell">Phone</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">
                  <div>{user.name}</div>
                  <div className="text-muted-foreground text-sm md:hidden">{user.email}</div>
              </TableCell>
              <TableCell className="hidden md:table-cell">{user.email}</TableCell>
              <TableCell className="hidden sm:table-cell">{user.phone || 'N/A'}</TableCell>
              <TableCell>
                 <Badge className={`${roleColors[user.role] || ''}`} variant="outline">{user.role}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="icon" onClick={() => onView(user)} title={`View ${user.name}`}>
                  <View className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onEdit(user)} title={`Edit ${user.name}`}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(user)} title={`Delete ${user.name}`}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
