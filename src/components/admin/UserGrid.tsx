
'use client';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, MoreVertical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { User } from '@/app/admin/users/page';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '../ui/dropdown-menu';

interface UserGridProps {
  users: User[];
  onView: (user: User) => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

const roleColors: Record<User['role'], string> = {
    admin: 'border-purple-500/50 bg-purple-50 text-purple-800',
    faculty: 'border-green-500/50 bg-green-50 text-green-800',
    student: 'border-blue-500/50 bg-blue-50 text-blue-800',
};

const getInitials = (name: string) => {
    if (!name) return '??';
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

export function UserGrid({ users, onView, onEdit, onDelete }: UserGridProps) {

  if (!users || users.length === 0) {
    return <p className="text-center text-muted-foreground py-16">No users found for this filter.</p>
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {users.map((user) => (
        <Card key={user.id} className="flex flex-col">
          <CardHeader className="flex flex-row items-center gap-4">
            <Avatar>
                <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${user.name}`} alt={user.name} />
                <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <CardTitle className="text-base">{user.name}</CardTitle>
                <CardDescription className="truncate">{user.email}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex-grow space-y-2 text-sm text-muted-foreground">
             <div className="flex justify-between items-center">
                <span>Role:</span>
                <Badge className={`${roleColors[user.role] || ''} capitalize`} variant="outline">{user.role}</Badge>
             </div>
             {user.role === 'student' && user.rollNo && (
                <div className="flex justify-between items-center">
                    <span>Roll No:</span>
                    <span>{user.rollNo}</span>
                </div>
             )}
              {user.department && (
                <div className="flex justify-between items-center">
                    <span>Dept:</span>
                    <span className="truncate text-right">{user.department}</span>
                </div>
             )}
          </CardContent>
          <CardFooter className="p-2 pt-0">
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="w-full justify-center">
                        Actions <MoreVertical className="h-4 w-4 ml-2"/>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onView(user)}>View Full Profile</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(user)}>Edit User</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onDelete(user)} className="text-destructive focus:text-destructive">
                        Delete User
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
