'use client';

import { useMemo, useState } from 'react';
import {
  useFirestore,
  useCollection,
  updateDocumentNonBlocking,
  addDocumentNonBlocking,
} from '@/firebase';
import { collection, doc, query, writeBatch } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { UserTable } from '@/components/admin/UserTable';
import { UserFormDialog, type NewUserPayload } from '@/components/admin/UserFormDialog';
import { toast } from 'sonner';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'faculty' | 'admin';
}

export default function UserManagementPage() {
  const firestore = useFirestore();
  const router = useRouter();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);

  const { data: users, isLoading } = useCollection<User>(usersQuery);

  const handleAddNewUser = () => {
    setEditingUser(null);
    setIsDialogOpen(true);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setIsDialogOpen(true);
  };

  const handleDeleteUser = async (userToDelete: User) => {
    if (!firestore) return;
    if(confirm(`Are you sure you want to delete all database records for ${userToDelete.name}? This will remove their user profile and their role-specific data (student, faculty, etc.). This action is for demo purposes and doesn't remove the auth credential.`)) {
        try {
            const batch = writeBatch(firestore);

            const userDocRef = doc(firestore, 'users', userToDelete.id);
            batch.delete(userDocRef);

            if (userToDelete.role) {
                const roleCollectionPath = `${userToDelete.role}s`; 
                const roleDocRef = doc(firestore, roleCollectionPath, userToDelete.id);
                batch.delete(roleDocRef);
            }

            await batch.commit();

            toast.success(`All database records for ${userToDelete.name} have been deleted.`);
            
        } catch (error) {
            console.error("Error deleting user documents:", error);
            toast.error("Failed to delete user data. Please try again.");
        }
    }
  };

  const handleSaveUser = async (payload: NewUserPayload) => {
    if (!firestore) return;

    if (editingUser) { // Update existing user
      const userDocRef = doc(firestore, 'users', editingUser.id);
      updateDocumentNonBlocking(userDocRef, { name: payload.name, role: payload.role });
      toast.success("User updated successfully.");

    } else { // Create new user
      const { email, role, name } = payload;
      if (!email || !role || !name) {
        toast.error("Please fill all fields for new user.");
        return;
      }
      
      const newUserId = `mock_${role}_${new Date().getTime()}`;

      const userDocRef = doc(firestore, 'users', newUserId);
        const newUserData = {
            id: newUserId,
            name: name,
            email: email,
            role: role,
        };
      addDocumentNonBlocking(userDocRef, newUserData);
      toast.success("New mock user created.");
    }
    setIsDialogOpen(false);
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
       <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
           </Button>
           <Button size="sm" onClick={handleAddNewUser}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New User
           </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>
              View, create, edit, and manage all user profiles and roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
            ) : (
                <UserTable
                  users={users || []}
                  onEdit={handleEditUser}
                  onDelete={handleDeleteUser}
                />
            )}
          </CardContent>
        </Card>
        <UserFormDialog
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            user={editingUser}
            onSave={handleSaveUser}
        />
      </main>
    </div>
  );
}
