'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';

const reportGroups = [
    {
        category: 'Attendance',
        reports: [
            { id: 'att_sec', title: 'Section-wise Report' },
            { id: 'att_yr', title: 'Year-wise Report' },
            { id: 'att_subj', title: 'Subject-wise Report' },
            { id: 'att_monthly', title: 'Consolidated Monthly' },
        ]
    },
    {
        category: 'Faculty',
        reports: [
            { id: 'fac_perf', title: 'Teaching Performance Index' },
            { id: 'fac_summary', title: 'Attendance & Punctuality' },
            { id: 'fac_progress', title: 'Syllabus Progress' },
        ]
    },
    {
        category: 'Students',
        reports: [
            { id: 'std_def', title: 'Defaulter List (Below 75%)' },
            { id: 'std_risk', title: 'At-Risk Analytics (Below 65%)' },
            { id: 'std_improve', title: 'Improvement Tracking' },
        ]
    },
    {
        category: 'Anti-Proxy',
        reports: [
            { id: 'proxy_validation', title: 'Validation Pass/Fail Ratio' },
            { id: 'proxy_device', title: 'Device Mismatch Logs' },
            { id: 'proxy_summary', title: 'Proxy Attempt Summary' },
        ]
    }
];

export default function HODReportsPage() {

     const handleGenerateReport = (reportTitle: string, format: 'PDF' | 'Excel') => {
        toast.info(`Generating ${reportTitle}...`, {
            description: `Your ${format} file will be downloaded shortly.`
        });
        setTimeout(() => {
             toast.success(`${reportTitle} has been downloaded.`);
        }, 2500);
    }

    return (
         <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Department Reports</h1>
                <p className="text-muted-foreground">Generate all necessary department-level reports.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {reportGroups.map(group => (
                    <Card key={group.category}>
                        <CardHeader>
                            <CardTitle>{group.category} Reports</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {group.reports.map(report => (
                                <div key={report.id} className="flex justify-between items-center p-3 border rounded-lg hover:bg-muted/50">
                                    <p className="font-medium text-sm">{report.title}</p>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="ghost" onClick={() => handleGenerateReport(report.title, 'Excel')}><FileSpreadsheet className="h-4 w-4" /></Button>
                                        <Button size="sm" variant="ghost" onClick={() => handleGenerateReport(report.title, 'PDF')}><FileText className="h-4 w-4" /></Button>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                ))}
            </div>

        </main>
    );
}
