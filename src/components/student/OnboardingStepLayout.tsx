'use client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface OnboardingStepLayoutProps {
    title: string;
    description: string;
    step: number;
    totalSteps: number;
    children: React.ReactNode;
    onBack?: () => void;
}

export default function OnboardingStepLayout({
    title,
    description,
    step,
    totalSteps,
    children,
    onBack,
}: OnboardingStepLayoutProps) {
    const router = useRouter();

    const handleBack = onBack || (() => router.back());

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 text-white p-4 relative overflow-hidden">
             <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade bg-gray-900/40 border-gray-700 backdrop-blur-lg z-10">
                <CardHeader>
                    <div className="flex justify-between items-center mb-2">
                        <Button variant="ghost" size="sm" onClick={handleBack} className="disabled:opacity-50 hover:bg-white/10">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back
                        </Button>
                        <span className="text-sm font-medium text-gray-400">
                            Step {step}/{totalSteps}
                        </span>
                    </div>
                    <CardTitle className="text-xl pt-2">{title}</CardTitle>
                    <CardDescription className="text-gray-300">{description}</CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </main>
    );
}
