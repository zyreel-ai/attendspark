
'use client';
import { usePathname } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const stepDetails: { [key: string]: { title: string, description: string } } = {
    '/faculty/register': { title: 'Create Your Faculty Account', description: 'Step 1/3: Basic Information' },
    '/faculty/register/step-2': { title: 'Verify Your Account', description: 'Step 2/3: Phone & Email Verification' },
    '/faculty/register/step-3': { title: 'Complete Your Profile', description: 'Step 3/3: Professional Details' },
};

export default function FacultyRegisterLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const details = stepDetails[pathname] || { title: 'Faculty Registration', description: 'Please follow the steps.'};

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="absolute inset-0 aurora-background"></div>
            <div className="z-10 w-full max-w-md">
                 <Card className="w-full animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md">
                    <CardHeader className="text-center p-6">
                        <CardTitle className="text-2xl pt-2">{details.title}</CardTitle>
                        <CardDescription>{details.description}</CardDescription>
                    </CardHeader>
                    {children}
                </Card>
            </div>
        </main>
    );
}
