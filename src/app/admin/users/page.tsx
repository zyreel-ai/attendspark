
'use client';

import { useMemo, useState } from 'react';
import {
  useFirestore,
  useCollection,
  updateDocumentNonBlocking,
  setDocumentNonBlocking,
  useMemoFirebase,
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
import { PlusCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { UserTable } from '@/components/admin/UserTable';
import { UserFormDialog, type NewUserPayload } from '@/components/admin/UserFormDialog';
import { toast } from 'sonner';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'faculty' | 'admin';
  studentId?: string;
  facultyId?: string;
  adminId?: string;
}

export default function UserManagementPage() {
  const firestore = useFirestore();
  const router = useRouter();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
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
    if(confirm(`Are you sure you want to delete all database records for ${userToDelete.name}? This action is for demo purposes and doesn't remove the auth credential.`)) {
        try {
            const batch = writeBatch(firestore);

            const userDocRef = doc(firestore, 'users', userToDelete.id);
            batch.delete(userDocRef);

            // In a real app with more complex relationships, you'd use a cloud function to cascade deletes.
            // This is a simplified client-side batch for demo purposes.

            await batch.commit();
            toast.success(`All database records for ${userToDelete.name} have been deleted.`);
        } catch (error) {
            console.error("Error deleting user documents:", error);
            toast.error("Failed to delete user data. Check console for details.");
        }
    }
  };

  const handleSaveUser = async (payload: NewUserPayload) => {
    if (!firestore) return;

    try {
        if (editingUser) { // Update existing user
            const userDocRef = doc(firestore, 'users', editingUser.id);
            // Only name can be updated in this simplified form. Role/email/ID changes are complex.
            await updateDocumentNonBlocking(userDocRef, { name: payload.name });
            toast.success("User updated successfully.");
        } else { // Create new user
            const { email, role, name, id: roleId } = payload;
            if (!email || !role || !name || !roleId) {
                toast.error("Please fill all required fields for the new user.");
                return;
            }
            
            // In a real app, you would trigger a backend function to create the Firebase Auth user
            // and send an invitation link. For this demo, we'll create a mock user document directly.
            const newUserId = `mock_${roleId}`;

            const newUserData: Omit<User, 'id'> & { id: string } = {
                id: newUserId,
                name: name,
                email: email,
                role: role,
            };
            
            if(role === 'student') newUserData.studentId = roleId;
            if(role === 'faculty') newUserData.facultyId = roleId;
            if(role === 'admin') newUserData.adminId = roleId;
            
            const userDocRef = doc(firestore, 'users', newUserId);
            // Using setDoc here because we are defining the document ID.
            await setDocumentNonBlocking(userDocRef, newUserData); 
            toast.success("New mock user created successfully.", {
                description: "This user cannot log in. In a real app, an invitation email would be sent."
            });
        }
        setIsDialogOpen(false);
        setEditingUser(null);
    } catch(error) {
        console.error("Error saving user:", error);
        toast.error("Failed to save user. See console for details.");
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
       <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold">User Management</h1>
           <Button size="sm" onClick={handleAddNewUser}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New User
           </Button>
        </div>
        <Card className="animate-slideUpAndFade">
          <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>
              View, create, edit, and manage all user profiles and roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
                <div className="space-y-2 animate-pulse">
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
            onOpenChange={(isOpen) => {
                if(!isOpen) setEditingUser(null);
                setIsDialogOpen(isOpen);
            }}
            user={editingUser}
            onSave={handleSaveUser}
        />
      </main>
    </div>
  );
}
