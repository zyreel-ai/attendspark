'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useUser, useCollection, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { Trash2, PlusCircle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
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

        const classData = {
            subject,
            courseCode,
            facultyId: user.uid,
        };

        addDocumentNonBlocking(collection(firestore, 'classes'), classData);
        setSubject('');
        setCourseCode('');
    };

    const handleDeleteClass = (classId: string) => {
        if (!firestore) return;
        if(confirm('Are you sure you want to delete this class?')) {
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
                <div className="grid gap-8 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Add a New Class</CardTitle>
                            <CardDescription>Enter the details for a new class you are teaching.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="subject">Subject Name</Label>
                                <Input
                                    id="subject"
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    placeholder="e.g., Advanced Quantum Physics"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="course-code">Course Code</Label>
                                <Input
                                    id="course-code"
                                    value={courseCode}
                                    onChange={(e) => setCourseCode(e.target.value)}
                                    placeholder="e.g., PHYS-401"
                                />
                            </div>
                            <Button onClick={handleAddClass} className="w-full">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Class
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Your Classes</CardTitle>
                             <CardDescription>The list of classes you currently manage.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {isLoading && <p>Loading classes...</p>}
                            {classes && classes.length === 0 && !isLoading && (
                                <p className="text-center text-muted-foreground">You haven't added any classes yet.</p>
                            )}
                            <div className="max-h-96 space-y-2 overflow-y-auto">
                                {classes?.map((c) => (
                                    <div key={c.id} className="flex items-center justify-between rounded-md border p-4">
                                        <div>
                                            <p className="font-semibold">{c.subject}</p>
                                            <p className="text-sm text-muted-foreground">{c.courseCode}</p>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClass(c.id)}>
                                            <Trash2 className="h-5 w-5 text-red-500" />
                                        </Button>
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
