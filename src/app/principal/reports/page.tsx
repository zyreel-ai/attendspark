'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

const reports = [
    { 
        title: "Consolidated Attendance Report", 
        description: "Month-wise attendance summary for all departments, years, and sections.",
        id: 'consolidated_attendance'
    },
    { 
        title: "Department Strength Report", 
        description: "Student and faculty headcount for each department.",
        id: 'department_strength'
    },
    { 
        title: "Faculty Productivity Index", 
        description: "A report on faculty punctuality, lectures taken, and syllabus completion.",
        id: 'faculty_productivity'
    },
    { 
        title: "Defaulters Overview", 
        description: "A list of all students with attendance below the 75% threshold.",
        id: 'defaulters_overview'
    },
    { 
        title: "Geo-Fencing Compliance Report", 
        description: "An audit of out-of-campus marking attempts and GPS deviations.",
        id: 'geofence_compliance'
    },
     { 
        title: "Proxy Audit Trail", 
        description: "Detailed log of all flagged proxy attempts and actions taken.",
        id: 'proxy_audit'
    },
];

const ReportCard = ({ title, description, onGenerate }: { title: string; description: string; onGenerate: (format: 'PDF' | 'Excel') => void }) => (
    <Card className="animate-slideUpAndFade">
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onGenerate('Excel')}><FileSpreadsheet className="mr-2 h-4 w-4" /> Export Excel</Button>
            <Button onClick={() => onGenerate('PDF')}><FileText className="mr-2 h-4 w-4" /> Generate PDF</Button>
        </CardContent>
    </Card>
)

export default function PrincipalReportsPage() {

    const handleGenerateReport = (reportTitle: string, format: 'PDF' | 'Excel') => {
        toast.info(`Generating ${reportTitle} report...`, {
            description: `Your ${format} file will be downloaded shortly.`
        });
        // In a real app, this would trigger a background API call.
        // We'll simulate a download after a short delay.
        setTimeout(() => {
             toast.success(`${reportTitle} has been downloaded.`);
        }, 2500);
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">Report Generation</h1>
                    <p className="text-muted-foreground">Generate all high-level institutional reports with a single click.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {reports.map((report, index) => (
                    <ReportCard 
                        key={report.id}
                        title={report.title} 
                        description={report.description}
                        onGenerate={(format) => handleGenerateReport(report.title, format)}
                    />
                ))}
            </div>
        </main>
    );
}
