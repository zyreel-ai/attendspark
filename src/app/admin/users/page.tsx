
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { PlusCircle, Search } from 'lucide-react';
import { UserTable } from '@/components/admin/UserTable';
import { UserFormDialog, type NewUserPayload } from '@/components/admin/UserFormDialog';
import { UserProfileDialog } from '@/components/admin/UserProfileDialog';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
  const searchParams = useSearchParams();
  
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const initialTab = searchParams.get('tab') || 'all';
  const [activeTab, setActiveTab] = useState(initialTab);
  
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['all', 'student', 'faculty', 'admin'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading } = useCollection<User>(usersQuery);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    let filtered = users;

    // Filter by role based on the active tab
    if (activeTab !== 'all') {
      filtered = filtered.filter(user => user.role === activeTab);
    }
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return filtered;
  }, [users, searchTerm, activeTab]);

  const roleCounts = useMemo(() => {
    if (!users) return { all: 0, student: 0, faculty: 0, admin: 0 };
    return {
        all: users.length,
        student: users.filter(u => u.role === 'student').length,
        faculty: users.filter(u => u.role === 'faculty').length,
        admin: users.filter(u => u.role === 'admin').length,
    }
  }, [users]);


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

    setIsSaving(true);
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

            const functions = getFunctions();
            const createUser = httpsCallable(functions, 'createUser'); 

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
    } finally {
        setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
       <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <h1 className="text-2xl font-semibold">User Management</h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
             <Card className="animate-slideUpAndFade">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">All Users</CardTitle></CardHeader>
                <CardContent>{isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{roleCounts.all}</div>}</CardContent>
            </Card>
             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Students</CardTitle></CardHeader>
                <CardContent>{isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{roleCounts.student}</div>}</CardContent>
            </Card>
             <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Faculty</CardTitle></CardHeader>
                <CardContent>{isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{roleCounts.faculty}</div>}</CardContent>
            </Card>
             <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Admins</CardTitle></CardHeader>
                <CardContent>{isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{roleCounts.admin}</div>}</CardContent>
            </Card>
        </div>

        <Card className="animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                 <div>
                    <CardTitle>User Registry</CardTitle>
                    <CardDescription>View, search, edit, and manage all user profiles and roles.</CardDescription>
                </div>
                 <div className="flex w-full sm:w-auto gap-2">
                     <div className="relative flex-grow sm:flex-grow-0">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                        type="search"
                        placeholder="Search by name or email..."
                        className="pl-8 sm:w-[200px] md:w-[300px]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                     <Button size="sm" className="whitespace-nowrap" onClick={handleAddNewUser}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add User
                    </Button>
                </div>
            </div>
          </CardHeader>
          <CardContent>
             <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="student">Students</TabsTrigger>
                    <TabsTrigger value="faculty">Faculty</TabsTrigger>
                    <TabsTrigger value="admin">Admins</TabsTrigger>
                </TabsList>
                <div className="mt-4">
                     {isLoading ? (
                        <div className="space-y-2 pt-4">
                          <Skeleton className="h-12 w-full" />
                          <Skeleton className="h-12 w-full" />
                          <Skeleton className="h-12 w-full" />
                        </div>
                    ) : (
                        <UserTable
                          users={filteredUsers}
                          onView={handleViewUser}
                          onEdit={handleEditUser}
                          onDelete={handleDeleteUser}
                        />
                    )}
                </div>
            </Tabs>
          </CardContent>
        </Card>
        <UserFormDialog
            isOpen={isFormDialogOpen}
            onOpenChange={setIsFormDialogOpen}
            user={editingUser}
            onSave={handleSaveUser}
            isSaving={isSaving}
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

    