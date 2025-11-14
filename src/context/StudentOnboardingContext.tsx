'use client';
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';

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
        // Load initial state from local storage if available
        if (typeof window !== 'undefined') {
            const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (savedData) {
                try {
                    return JSON.parse(savedData);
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
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedData));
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
