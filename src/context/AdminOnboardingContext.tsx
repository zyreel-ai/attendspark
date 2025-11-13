'use client';
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';

// Define the shape of the form data
interface AdminFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    fullName?: string;
    email?: string;
    password?: string; // Should be handled carefully and not stored long-term
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    address?: string;
    role: 'admin';
    adminID?: string;
    department?: string;
    designation?: string;
    collegeName?: string;
    officeContact?: string;
    officialEmail?: string;
    createdAt?: any;
    sessionStart?: number;
}

// Define the context type
interface AdminOnboardingContextType {
    formData: AdminFormData;
    updateFormData: (newData: Partial<AdminFormData>) => void;
    resetFormData: () => void;
}

// Initial state for the form data
const initialState: AdminFormData = {
    role: 'admin',
};

const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Create the context
const AdminOnboardingContext = createContext<AdminOnboardingContextType | undefined>(undefined);

// Create the provider component
export const AdminOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<AdminFormData>(initialState);
    const router = useRouter();
    const pathname = usePathname();

    const resetAndRedirect = () => {
        setFormData(initialState);
        router.push('/signup'); // Redirect to role selection
        toast.error("Your session has expired. Please start over.");
    };

    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const isOboardingRoute = pathname.startsWith('/signup/admin');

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


    const updateFormData = (newData: Partial<AdminFormData>) => {
        setFormData(prevData => {
            // Start the session timer on the first update (i.e., phone verification)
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
        <AdminOnboardingContext.Provider value={{ formData, updateFormData, resetFormData }}>
            {children}
        </AdminOnboardingContext.Provider>
    );
};

// Create a custom hook for easy access to the context
export const useAdminOnboarding = (): AdminOnboardingContextType => {
    const context = useContext(AdminOnboardingContext);
    if (!context) {
        throw new Error('useAdminOnboarding must be used within a AdminOnboardingProvider');
    }
    return context;
};
