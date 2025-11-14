'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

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

// Create the context
const FacultyOnboardingContext = createContext<FacultyOnboardingContextType | undefined>(undefined);

// Create the provider component
export const FacultyOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<FacultyFormData>(initialState);

    const updateFormData = (newData: Partial<FacultyFormData>) => {
        setFormData(prevData => ({ ...prevData, ...newData }));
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
