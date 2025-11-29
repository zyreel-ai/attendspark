
'use client';

import { useMemo, useState } from 'react';
import {
  useFirestore,
  useCollection,
  updateDocumentNonBlocking,
  setDocumentNonBlocking,
  useMemoFirebase,
  useAuth
} from '@/firebase';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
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
  const auth = useAuth(); // Using the main auth instance for creating users
  const router = useRouter();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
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
    if (!firestore || !auth) return;

    try {
        if (editingUser) { // Update existing user's name
            const userDocRef = doc(firestore, 'users', editingUser.id);
            await updateDocumentNonBlocking(userDocRef, { name: payload.name });
            toast.success("User updated successfully.");
        } else { // Create new user
            const { email, role, name, roleId, password } = payload;
            if (!email || !role || !name || !roleId || !password) {
                toast.error("All fields are required for a new user.");
                return;
            }
            
            // This is a simplified flow. In a production app, you'd use a secure backend function
            // to create the user to avoid exposing admin credentials on the client.
            // For this demo, we'll assume a temporary admin-level auth instance is available.
            
            // Step 1: Create the auth user
            // In a real app, you would NOT do this on the client. This is for demo purposes.
            // You'd call a Cloud Function that uses the Admin SDK.
            toast.info("Creating authentication credential...");

            // IMPORTANT: In a real app, you would not use the client-side auth like this
            // as it might not have the necessary permissions. This would be a Cloud Function.
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const newUserId = userCredential.user.uid;
            
            // Step 2: Create the Firestore user document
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
            await setDocumentNonBlocking(userDocRef, newUserData); 
            toast.success("New user created successfully.", {
                description: `Auth UID: ${newUserId}. The user can now log in.`
            });
        }
        setIsDialogOpen(false);
        setEditingUser(null);
    } catch(error: any) {
        console.error("Error saving user:", error);
        toast.error("Failed to save user.", {
            description: error.code === 'auth/email-already-in-use' ? 'This email address is already in use.' : error.message
        });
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
