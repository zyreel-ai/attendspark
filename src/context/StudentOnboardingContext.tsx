'use client';
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';

// Define the shape of the form data
interface StudentFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    verificationId?: string; // To hold verification ID from phone auth
    otp?: string; // To hold the OTP for linking
    fullName?: string;
    email?: string;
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
}

// Define the context type
interface StudentOnboardingContextType {
    formData: StudentFormData;
    updateFormData: (newData: Partial<StudentFormData>) => void;
    resetFormData: () => void;
}

// Local storage key
const LOCAL_STORAGE_KEY = 'student-onboarding-form';

// Initial state for the form data
const initialState: StudentFormData = {
    role: 'student',
    attendancePercentage: 0,
};

// Create the context
const StudentOnboardingContext = createContext<StudentOnboardingContextType | undefined>(undefined);

// Create the provider component
export const StudentOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<StudentFormData>(() => {
        if (typeof window !== 'undefined') {
            const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (savedData) {
                try {
                    const parsed = JSON.parse(savedData);
                    // Don't persist sensitive linking data on page reload for security.
                    delete parsed.verificationId;
                    delete parsed.otp;
                    return parsed;
                } catch (e) {
                    console.error("Failed to parse student onboarding data from localStorage", e);
                }
            }
        }
        return initialState;
    });

    const updateFormData = (newData: Partial<StudentFormData>) => {
        setFormData(prevData => {
            const updatedData = { ...prevData, ...newData };
            if (typeof window !== 'undefined') {
                // Create a clone to avoid mutating state before setting it
                const storableData = { ...updatedData };
                // Never store sensitive linking data in localStorage
                delete storableData.verificationId;
                delete storableData.otp;
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(storableData));
            }
            return updatedData;
        });
    };
    
    const resetFormData = () => {
        setFormData(initialState);
         if (typeof window !== 'undefined') {
            localStorage.removeItem(LOCAL_STORAGE_KEY);
        }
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
