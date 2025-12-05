'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

const reports = [
    { 
        title: "Course-wise Attendance Report", 
        description: "Detailed attendance percentages for every course and subject.",
        id: 'course_attendance'
    },
    { 
        title: "Department Academic Performance", 
        description: "Compares attendance with internal marks across departments.",
        id: 'dept_academic'
    },
    { 
        title: "Defaulters Summary", 
        description: "A comprehensive list of all students with attendance below 75%.",
        id: 'defaulters_summary'
    },
    { 
        title: "Subject-wise Analysis", 
        description: "Deep dive into attendance trends for individual subjects.",
        id: 'subject_analysis'
    },
    { 
        title: "Faculty Teaching Efficiency", 
        description: "Report on lecture engagement and syllabus completion.",
        id: 'faculty_efficiency'
    },
     { 
        title: "Final Eligibility Summary", 
        description: "Official list of students eligible/ineligible for final exams.",
        id: 'eligibility_summary'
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

export default function DeanReportsPage() {

    const handleGenerateReport = (reportTitle: string, format: 'PDF' | 'Excel') => {
        toast.info(`Generating ${reportTitle} report...`, {
            description: `Your ${format} file will be downloaded shortly.`
        });
        setTimeout(() => {
             toast.success(`${reportTitle} has been downloaded.`);
        }, 2500);
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">Academic Report Generator</h1>
                    <p className="text-muted-foreground">Generate reports related to academic performance and integrity.</p>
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
