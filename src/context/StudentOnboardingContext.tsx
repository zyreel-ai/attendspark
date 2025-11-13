'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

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

// Create the context
const StudentOnboardingContext = createContext<StudentOnboardingContextType | undefined>(undefined);

// Create the provider component
export const StudentOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<StudentFormData>(initialState);

    const updateFormData = (newData: Partial<StudentFormData>) => {
        setFormData(prevData => ({ ...prevData, ...newData }));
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
