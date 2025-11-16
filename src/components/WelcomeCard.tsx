'use client';
import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { studentQuotes, facultyQuotes, adminQuotes } from '@/lib/quotes';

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
        // This code now runs only on the client, after the component has mounted.
        // This prevents server-client mismatch (hydration error).
        setCurrentTime(new Date());
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []); // Empty dependency array ensures this runs once on mount.

    const dailyQuote = useMemo(() => {
        if (!userRole || !currentTime) return "";
        
        // The logic is safe here because it depends on currentTime, which is only set on the client.
        const dayOfYear = Math.floor((currentTime.getTime() - new Date(currentTime.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));

        let quoteList: string[] = [];
        if (userRole === 'student') quoteList = studentQuotes;
        else if (userRole === 'faculty') quoteList = facultyQuotes;
        else if (userRole === 'admin') quoteList = adminQuotes;

        if (quoteList.length > 0) {
            const quoteIndex = dayOfYear % quoteList.length;
            return quoteList[quoteIndex];
        }
        return "";

    }, [userRole, currentTime]);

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
        <Card className="animate-slideUpAndFade">
            <CardHeader className="p-4 md:p-6">
                <div className="flex justify-between items-start animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                    <div>
                        <CardTitle className="text-xl md:text-2xl">Welcome back, {userName || 'User'}!</CardTitle>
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
            <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
                <div className="flex flex-col items-end gap-2 text-right">
                     {dailyQuote && (
                        <blockquote className="w-full text-sm md:text-base italic text-muted-foreground animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                            &ldquo;{dailyQuote}&rdquo;
                        </blockquote>
                    )}
                     {currentTime ? (
                        <p className="text-xs md:text-sm text-muted-foreground animate-slideUpAndFade" style={{animationDelay: '200ms'}}>{formatTime(currentTime)}</p>
                    ) : (
                        <Skeleton className="h-6 w-24" />
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
