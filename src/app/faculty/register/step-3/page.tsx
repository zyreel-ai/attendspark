'use client';
import { Suspense, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, X, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import LoadingSpinner from '@/components/LoadingSpinner';


const departments = [
    "Computer Science",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Business Administration",
];

const designations = [
    'Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Class Incharge'
]

function ProfileCompletionForm() {
    const { user, isUserLoading } = useAuth();
    const firestore = useFirestore();
    const router = useRouter();

    const [name, setName] = useState('');
    const [department, setDepartment] = useState('');
    const [designation, setDesignation] = useState('');
    const [courses, setCourses] = useState<string[]>([]);
    const [courseInput, setCourseInput] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    useEffect(() => {
        if(user?.displayName) {
            setName(user.displayName);
        }
    }, [user]);

    const handleAddCourse = () => {
        if (courseInput && !courses.includes(courseInput)) {
            setCourses([...courses, courseInput]);
            setCourseInput('');
        }
    };

    const handleRemoveCourse = (courseToRemove: string) => {
        setCourses(courses.filter((c: string) => c !== courseToRemove));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore) {
            toast.error("Authentication session has expired. Please log in again.");
            return;
        }
        if (!name || !department || !designation) {
            toast.error('Please fill in your name, department, and designation.');
            return;
        }

        setIsSaving(true);
        try {
            const batch = writeBatch(firestore);
            const userDocRef = doc(firestore, 'users', user.uid);
            const publicProfileRef = doc(firestore, 'public_profiles', user.uid);
            
            const userData = {
                name,
                department,
                designation,
                courses,
            };

            batch.update(userDocRef, userData);
            batch.update(publicProfileRef, { name, department, designation });
            
            await batch.commit();

            toast.success("Profile completed successfully! Redirecting...");
            router.push('/faculty/dashboard');

        } catch (error) {
            console.error("Error completing profile:", error);
            toast.error("Failed to complete profile. Please try again.");
            setIsSaving(false);
        }
    };

    if (isUserLoading) {
        return <LoadingSpinner />;
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Dr. Jane Smith" disabled={isSaving} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Select value={department} onValueChange={setDepartment} disabled={isSaving}>
                    <SelectTrigger><SelectValue placeholder="Select your department" /></SelectTrigger>
                    <SelectContent>
                        {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="designation">Designation</Label>
                <Select value={designation} onValueChange={setDesignation} disabled={isSaving}>
                    <SelectTrigger><SelectValue placeholder="Select your designation" /></SelectTrigger>
                    <SelectContent>
                        {designations.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="courses">Courses Handled (Optional)</Label>
                <div className="flex gap-2">
                    <Input id="courses" value={courseInput} onChange={(e) => setCourseInput(e.target.value)} placeholder="e.g., CS-101" disabled={isSaving} />
                    <Button type="button" variant="outline" onClick={handleAddCourse} disabled={isSaving}><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                    {courses.map((course: string) => (
                        <Badge key={course} variant="secondary">
                            {course}
                            <button type="button" onClick={() => handleRemoveCourse(course)} className="ml-2 rounded-full hover:bg-muted-foreground/20">
                                <X className="h-3 w-3"/>
                            </button>
                        </Badge>
                    ))}
                </div>
            </div>
            <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                Complete Profile
            </Button>
        </form>
    );
};

export default function FacultyProfileCompletionPage() {
    return (
        <Suspense fallback={<LoadingSpinner />}>
            <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
                <Card className="w-full max-w-md animate-fadeIn">
                    <CardHeader>
                    <CardTitle>Complete Your Profile</CardTitle>
                    <CardDescription>Please provide a few more details to set up your faculty account.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ProfileCompletionForm />
                    </CardContent>
                </Card>
            </main>
        </Suspense>
    );
}
