
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';

const roles = [
    {
        title: "Principal (Head of Institution)",
        level: "Highest academic and administrative authority",
        permissions: [
            "View entire institution attendance (students + faculty)",
            "View geofencing accuracy, proxy alerts, and irregularities",
            "View all department dashboards and analytics",
            "Approve major attendance corrections and policy changes",
            "Lock/unlock attendance after daily/weekly cycle",
            "Generate institution-level reports (PDF/Excel)",
        ]
    },
    {
        title: "Dean (Academics / Administration)",
        level: "Supervises academic performance across all departments",
        permissions: [
            "View attendance data and analytics across all departments",
            "Approve departmental timetables and academic calendars",
            "Validate attendance correction requests across departments",
            "Track daily/weekly attendance trends and monitor low attendance warnings",
            "View proxy detection logs and system health",
        ]
    },
    {
        title: "HOD (Head of Department)",
        level: "Head of a specific department (e.g., CSE, ECE)",
        permissions: [
            "Manage faculty schedules for the department",
            "View and download department-wide attendance reports",
            "Approve/reject attendance corrections within the department",
            "Monitor geofencing issues and proxy alerts for their department",
            "Assign Class Incharges and manage faculty leaves",
        ]
    },
    {
        title: "Principal Secretary / Chairman",
        level: "Management / Trust authority (not in daily academics)",
        permissions: [
            "Read-only access to institution-wide attendance summary",
            "View high-level proxy summary and geofence accuracy",
            "Monitor faculty and student attendance trends",
            "Cannot modify any academic data or approve requests",
        ]
    },
    {
        title: "Administrative Officer / Registrar",
        level: "Handles student & faculty administrative records",
        permissions: [
            "Add, update, and delete student and faculty records",
            "Manage sections, batches, and roll numbers",
            "Update academic calendar, holidays, and events",
            "Initiate and manage attendance correction requests from students",
            "Bulk upload student/faculty data via Excel/CSV",
        ]
    },
];

const PermissionItem = ({ text }: { text: string }) => (
    <li className="flex items-start gap-2">
        <CheckCircle className="h-4 w-4 mt-1 text-green-500 shrink-0" />
        <span className="text-muted-foreground">{text}</span>
    </li>
);

export default function AdminRolesPage() {

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <h1 className="text-2xl font-semibold">Admin Role Permissions</h1>
            
             <Card className="animate-slideUpAndFade">
                <CardHeader>
                    <CardTitle>Understanding Admin Roles</CardTitle>
                    <CardDescription>
                        AttendSpark provides a granular permission system based on the standard hierarchy of an engineering college. Each role has a specific set of capabilities.
                    </CardDescription>
                </CardHeader>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {roles.map((role, index) => (
                    <Card key={role.title} className="animate-slideUpAndFade" style={{ animationDelay: `${100 * (index + 1)}ms` }}>
                        <CardHeader>
                            <CardTitle>{role.title}</CardTitle>
                            <CardDescription>{role.level}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <h4 className="font-semibold mb-3">Key Permissions:</h4>
                            <ul className="space-y-2 text-sm">
                                {role.permissions.map(p => <PermissionItem key={p} text={p} />)}
                            </ul>
                        </CardContent>
                    </Card>
                ))}
            </div>

        </main>
    );
}
