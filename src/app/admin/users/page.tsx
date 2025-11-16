'use client';

import { useMemo, useState } from 'react';
import {
  useFirestore,
  useCollection,
  updateDocumentNonBlocking,
} from '@/firebase';
import { collection, doc, query, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/firebase';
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
  const auth = useAuth();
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
    if(confirm(`Are you sure you want to delete all database records for ${userToDelete.name}? This will remove their user profile and their role-specific data (student, faculty, etc.). This action cannot be undone.`)) {
        try {
            const batch = writeBatch(firestore);

            // 1. Delete the main user document
            const userDocRef = doc(firestore, 'users', userToDelete.id);
            batch.delete(userDocRef);

            // 2. Delete the role-specific document
            if (userToDelete.role) {
                const roleCollectionPath = `${userToDelete.role}s`; // e.g., 'students', 'facultys', 'admins'
                const roleDocRef = doc(firestore, roleCollectionPath, userToDelete.id);
                batch.delete(roleDocRef);
            }

            await batch.commit();

            toast.success(`All database records for ${userToDelete.name} have been deleted.`);
            toast.warning('Note: The user authentication credential still exists. For full deletion, you must remove the user from the Firebase Console Authentication tab.');
            
        } catch (error) {
            console.error("Error deleting user documents:", error);
            toast.error("Failed to delete user data. Please try again.");
        }
    }
  };

  const handleSaveUser = async (payload: NewUserPayload) => {
    if (!firestore || !auth) return;

    if (editingUser) { // Update existing user
      const userDocRef = doc(firestore, 'users', editingUser.id);
      updateDocumentNonBlocking(userDocRef, { name: payload.name, role: payload.role });
      
      if(editingUser.role !== payload.role) {
        toast.warning(`User role changed. You may need to manually create their new role profile and delete the old one from the ${editingUser.role}s collection.`);
      } else {
        toast.success("User updated successfully.");
      }

    } else { // Create new user
      const { email, password, role, name } = payload;
      if (!email || !password || !role || !name) {
        toast.error("Please fill all fields for new user.");
        return;
      }
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const newUser = userCredential.user;
        
        const batch = writeBatch(firestore);

        // 1. Create the main user document
        const userDocRef = doc(firestore, 'users', newUser.uid);
        const newUserData = {
            id: newUser.uid,
            name: name,
            email: email,
            role: role,
        };
        batch.set(userDocRef, newUserData);

        // 2. Create the role-specific document
        const roleCollectionPath = `${role}s`;
        const roleDocRef = doc(firestore, roleCollectionPath, newUser.uid);
        const roleData: any = {
            uid: newUser.uid,
            email: email,
            fullName: name,
            role: role,
            isPhoneVerified: false, // Phone not verified via this flow
            createdAt: serverTimestamp()
        };
        if (role === 'student' && payload.studentID) roleData.studentID = payload.studentID;
        if (role === 'faculty' && payload.facultyID) roleData.facultyID = payload.facultyID;
        if (role === 'admin' && payload.adminID) roleData.adminID = payload.adminID;
        
        batch.set(roleDocRef, roleData);
        
        await batch.commit();

        toast.success("New user created and fully provisioned.");
      } catch (error: any) {
        console.error("Error creating user:", error);
        toast.error(error.message || "Failed to create user.");
      }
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
        <Card className="shadow-xl">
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
