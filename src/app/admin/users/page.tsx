
'use client';

import { useMemo, useState } from 'react';
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
  useAuth
} from '@/firebase';
import { collection, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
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
import { UserProfileDialog } from '@/components/admin/UserProfileDialog';
import { toast } from 'sonner';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'student' | 'faculty' | 'admin';
  rollNo?: string;
  department?: string;
  year?: string;
  section?: string;
  // For faculty
  courses?: string[];
  // For admin
  designation?: string;
}

export default function UserManagementPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading } = useCollection<User>(usersQuery);

  const handleAddNewUser = () => {
    setEditingUser(null);
    setIsFormDialogOpen(true);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setIsFormDialogOpen(true);
  };
  
  const handleViewUser = (user: User) => {
    setViewingUser(user);
    setIsProfileDialogOpen(true);
  }

  const handleDeleteUser = async (userToDelete: User) => {
    if (!firestore) return;
    if(confirm(`Are you sure you want to delete all database records for ${userToDelete.name}? This action is for demo purposes and doesn't remove the auth credential.`)) {
        try {
            const batch = writeBatch(firestore);

            const userDocRef = doc(firestore, 'users', userToDelete.id);
            const publicProfileRef = doc(firestore, 'public_profiles', userToDelete.id);
            batch.delete(userDocRef);
            batch.delete(publicProfileRef);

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
        if (editingUser) { // Update existing user's info
            const batch = writeBatch(firestore);
            const userDocRef = doc(firestore, 'users', editingUser.id);
            const publicProfileRef = doc(firestore, 'public_profiles', editingUser.id);
            
            const privateUpdate: Partial<User> = { 
              name: payload.name,
              department: payload.department,
              phone: payload.phone,
            };
            const publicUpdate: Partial<User> & {department?: string} = { name: payload.name, department: payload.department };

            if(editingUser.role === 'student'){
              privateUpdate.year = payload.year;
              privateUpdate.section = payload.section;
              privateUpdate.rollNo = payload.roleId;
              publicUpdate.department = payload.department;
            }
            
            batch.update(userDocRef, privateUpdate);
            batch.update(publicProfileRef, publicUpdate);

            await batch.commit();
            toast.success("User updated successfully.");
        } else { // Create new user
            const { email, role, name, roleId, password, department, year, section, phone } = payload;
            if (!email || !role || !name || !department) {
                toast.error("All fields except Year and Section are required for a new user.");
                return;
            }
            if (role === 'student' && (!year || !section || !roleId)) {
                 toast.error("Year, Section, and Roll Number are required for students.");
                 return;
            }
            
            toast.info("Creating user... This is a demo and may not work without server setup.");

            // In a real app, you would use a Cloud Function to create the auth user.
            // This is a client-side approximation for the demo.
            const functions = getFunctions();
            const createUser = httpsCallable(functions, 'createUser'); // Assumes a 'createUser' cloud function

            const { data: result }: any = await createUser({
                email,
                password,
                displayName: name,
            });

            const newUserId = result.uid;
            
            const batch = writeBatch(firestore);
            
            const newUserDocRef = doc(firestore, 'users', newUserId);
            const newPublicProfileRef = doc(firestore, 'public_profiles', newUserId);

            const privateUserData: Partial<User> & { id: string; role: User['role']; email: string; createdAt: any, phone: string, deviceBound: boolean } = {
                id: newUserId,
                name: name,
                email: email,
                role: role,
                department: department,
                phone: phone || '',
                createdAt: serverTimestamp(),
                deviceBound: false,
            };

            const publicProfileData: { name: string; role: User['role'], department?: string } = {
              name: name,
              role: role,
              department: department
            };
            
            if(role === 'student') {
              privateUserData.rollNo = roleId;
              privateUserData.year = year;
              privateUserData.section = section;
            }
            
            batch.set(newUserDocRef, privateUserData);
            batch.set(newPublicProfileRef, publicProfileData);
            
            await batch.commit();

            toast.success("New user created successfully.", {
                description: `Auth UID: ${newUserId}. The user can now log in.`
            });
        }
        setIsFormDialogOpen(false);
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
                  onView={handleViewUser}
                  onEdit={handleEditUser}
                  onDelete={handleDeleteUser}
                />
            )}
          </CardContent>
        </Card>
        <UserFormDialog
            isOpen={isFormDialogOpen}
            onOpenChange={(isOpen) => {
                if(!isOpen) setEditingUser(null);
                setIsFormDialogOpen(isOpen);
            }}
            user={editingUser}
            onSave={handleSaveUser}
        />
        <UserProfileDialog
            isOpen={isProfileDialogOpen}
            onOpenChange={setIsProfileDialogOpen}
            user={viewingUser}
        />
      </main>
    </div>
  );
}
