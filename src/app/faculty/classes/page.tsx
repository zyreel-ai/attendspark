'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useUser, useCollection, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Header from '@/components/Header';
import { Trash2, PlusCircle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

export default function ManageClassesPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const router = useRouter();

    const [subject, setSubject] = useState('');
    const [courseCode, setCourseCode] = useState('');

    const classesQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'classes'), where('facultyId', '==', user.uid));
    }, [firestore, user]);

    const { data: classes, isLoading } = useCollection<Class>(classesQuery);

    const handleAddClass = () => {
        if (!subject || !courseCode || !user) {
            alert('Please enter both a subject and a course code.');
            return;
        }

        // This feature is disabled for faculty as admins should manage class creation.
        // In a real app, you might have different logic.
        alert("Class creation is managed by the administrator via the Timetable page.");
    };

    const handleDeleteClass = (classId: string) => {
        if (!firestore) return;
        if(confirm('Are you sure you want to delete this class? This can only be undone by an administrator.')) {
            deleteDocumentNonBlocking(doc(firestore, 'classes', classId));
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4 w-fit">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <div className="grid gap-8 md:grid-cols-1">
                    <Card>
                        <CardHeader>
                            <CardTitle>Your Classes</CardTitle>
                             <CardDescription>The list of classes you currently manage. Class creation is handled by administrators.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {isLoading && <p>Loading classes...</p>}
                            {classes && classes.length === 0 && !isLoading && (
                                <p className="text-center text-muted-foreground">You are not assigned to any classes yet.</p>
                            )}
                            <div className="max-h-96 space-y-2 overflow-y-auto">
                                {classes?.map((c) => (
                                    <div key={c.id} className="flex items-center justify-between rounded-md border p-4">
                                        <div>
                                            <p className="font-semibold">{c.subject} ({c.courseCode})</p>
                                            <p className="text-sm text-muted-foreground">{c.dayOfWeek}, {c.startTime} - {c.endTime}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
