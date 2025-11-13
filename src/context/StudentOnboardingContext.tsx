'use client';
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';

// Define the shape of the form data
interface StudentFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    fullName?: string;
    email?: string;
    password?: string;
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    address?: string;
    role: 'student';
    collegeName?: string;
    studentID?: string;
    department?: string;
    year?: number;
    semester?: number;
    section?: string;
    admissionYear?: number;
    attendancePercentage: number;
    createdAt?: any; // To be replaced with serverTimestamp
    sessionStart?: number;
}

// Define the context type
interface StudentOnboardingContextType {
    formData: StudentFormData;
    updateFormData: (newData: Partial<StudentFormData>) => void;
    resetFormData: () => void;
}

// Initial state for the form data
const initialState: StudentFormData = {
    role: 'student',
    attendancePercentage: 0,
};

const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Create the context
const StudentOnboardingContext = createContext<StudentOnboardingContextType | undefined>(undefined);

// Create the provider component
export const StudentOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<StudentFormData>(initialState);
    const router = useRouter();
    const pathname = usePathname();

    const resetAndRedirect = () => {
        setFormData(initialState);
        router.push('/signup'); // Redirect to role selection
        toast.error("Your session has expired. Please start over.");
    };

    useEffect(() => {
        let timeoutId: NodeJS.Timeout;
        const isOboardingRoute = pathname.startsWith('/signup/student');

        if (isOboardingRoute && formData.sessionStart) {
            const timeElapsed = Date.now() - formData.sessionStart;
            
            if (timeElapsed > SESSION_TIMEOUT) {
                resetAndRedirect();
            } else {
                 // Set a timeout for the remaining time
                 timeoutId = setTimeout(resetAndRedirect, SESSION_TIMEOUT - timeElapsed);
            }
        }
        
        return () => clearTimeout(timeoutId);

    }, [formData.sessionStart, pathname, router]);


    const updateFormData = (newData: Partial<StudentFormData>) => {
        setFormData(prevData => {
            // Start the session timer on the first *real* update (i.e., after phone verification)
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
        <StudentOnboardingContext.Provider value={{ formData, updateFormData, resetFormData }}>
            {children}
        </StudentOnboardingContext.Provider>
    );
};

// Create a custom hook for easy access to the context
export const useStudentOnboarding = (): StudentOnboardingContextType => {
    const context = useContext(StudentOnboardingContext);
    if (!context) {
        throw new Error('useStudentOnboarding must be used within a StudentOnboardingProvider');
    }
    return context;
};
