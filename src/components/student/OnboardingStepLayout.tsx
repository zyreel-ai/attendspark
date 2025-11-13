'use client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Header from '../Header';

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
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col items-center justify-center p-4">
                <Card className="w-full max-w-md animate-slideUpAndFade bg-card/60 backdrop-blur-xl">
                    <CardHeader>
                        <div className="flex justify-between items-center mb-2">
                            <Button variant="ghost" size="sm" onClick={handleBack}>
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Back
                            </Button>
                            <span className="text-sm font-medium text-muted-foreground">
                                Step {step}/{totalSteps}
                            </span>
                        </div>
                        <CardTitle className="text-xl pt-2">{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </CardHeader>
                    <CardContent>{children}</CardContent>
                </Card>
            </main>
        </div>
    );
}
