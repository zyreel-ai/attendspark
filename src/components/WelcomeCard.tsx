'use client';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Skeleton } from './ui/skeleton';

interface WelcomeCardProps {
    userName?: string | null;
    userRole?: 'student' | 'faculty' | 'admin' | null;
}

const RoleBadge = ({ role }: { role: WelcomeCardProps['userRole'] }) => {
    if (!role) return null;

    const roleStyles = {
        student: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        faculty: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    };

    return (
        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${roleStyles[role]}`}>
            {role.charAt(0).toUpperCase() + role.slice(1)}
        </span>
    );
};


export default function WelcomeCard({ userName, userRole }: WelcomeCardProps) {
    const [currentTime, setCurrentTime] = useState<Date | null>(null);

    useEffect(() => {
        // Set the initial time once the component has mounted on the client
        setCurrentTime(new Date());

        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => {
            clearInterval(timer);
        };
    }, []); // Empty dependency array ensures this runs only on the client

    const formatDate = (date: Date) => {
        return date.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };

    return (
        <Card className="animate-slideUpAndFade bg-card/60 backdrop-blur-xl">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-2xl">Welcome back, {userName || 'User'}!</CardTitle>
                        {currentTime ? (
                             <CardDescription>
                                {formatDate(currentTime)}
                            </CardDescription>
                        ) : (
                            <Skeleton className="h-5 w-48 mt-1" />
                        )}
                    </div>
                    <RoleBadge role={userRole} />
                </div>
            </CardHeader>
            <CardContent>
                {currentTime ? (
                    <p className="text-4xl font-bold tracking-tight">{formatTime(currentTime)}</p>
                ) : (
                    <Skeleton className="h-10 w-40" />
                )}
            </CardContent>
        </Card>
    );
}
