'use client';
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';

// Define the shape of the form data
interface FacultyFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    fullName?: string;
    email?: string;
    password?: string; // Should be handled carefully and not stored long-term
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    address?: string;
    role: 'faculty';
    facultyID?: string;
    department?: string;
    designation?: string;
    qualification?: string;
    experienceYears?: number;
    subjectsHandled?: string[];
    collegeName?: string;
    createdAt?: any;
    sessionStart?: number;
}

// Define the context type
interface FacultyOnboardingContextType {
    formData: FacultyFormData;
    updateFormData: (newData: Partial<FacultyFormData>) => void;
    resetFormData: () => void;
}

// Initial state for the form data
const initialState: FacultyFormData = {
    role: 'faculty',
};

const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Create the context
const FacultyOnboardingContext = createContext<FacultyOnboardingContextType | undefined>(undefined);

// Create the provider component
export const FacultyOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<FacultyFormData>(initialState);
    const router = useRouter();
    const pathname = usePathname();

     const resetAndRedirect = () => {
        setFormData(initialState);
        router.push('/signup'); // Redirect to role selection
        toast.error("Your session has expired. Please start over.");
    };

     useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const isOboardingRoute = pathname.startsWith('/signup/faculty');

        if (isOboardingRoute && formData.sessionStart) {
            const timeElapsed = Date.now() - formData.sessionStart;
            if (timeElapsed > SESSION_TIMEOUT) {
                resetAndRedirect();
            } else {
                 timeoutId = setTimeout(resetAndRedirect, SESSION_TIMEOUT - timeElapsed);
            }
        }
        
        return () => clearTimeout(timeoutId);

    }, [formData.sessionStart, pathname, router]);

    const updateFormData = (newData: Partial<FacultyFormData>) => {
        setFormData(prevData => {
            if (!prevData.sessionStart && newData.isPhoneVerified) {
                return { ...prevData, ...newData, sessionStart: Date.now() };
            }
            return { ...prevData, ...newData };
        });
    };
    
    const resetFormData = () => {
        setFormData(initialState);
    };

    return (
        <FacultyOnboardingContext.Provider value={{ formData, updateFormData, resetFormData }}>
            {children}
        </FacultyOnboardingContext.Provider>
    );
};

// Create a custom hook for easy access to the context
export const useFacultyOnboarding = (): FacultyOnboardingContextType => {
    const context = useContext(FacultyOnboardingContext);
    if (!context) {
        throw new Error('useFacultyOnboarding must be used within a FacultyOnboardingProvider');
    }
    return context;
};
