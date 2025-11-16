'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

// Define the shape of the form data
interface FacultyFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    fullName?: string;
    email?: string;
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

const LOCAL_STORAGE_KEY = 'faculty-onboarding-form';


// Initial state for the form data
const initialState: FacultyFormData = {
    role: 'faculty',
};

// Create the context
const FacultyOnboardingContext = createContext<FacultyOnboardingContextType | undefined>(undefined);

// Create the provider component
export const FacultyOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<FacultyFormData>(() => {
        if (typeof window !== 'undefined') {
            const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (savedData) {
                try {
                    return JSON.parse(savedData);
                } catch (e) {
                    console.error("Failed to parse faculty onboarding data from localStorage", e);
                }
            }
        }
        return initialState;
    });

    const updateFormData = (newData: Partial<FacultyFormData>) => {
        setFormData(prevData => {
            const updatedData = { ...prevData, ...newData };
            if (typeof window !== 'undefined') {
                // Ensure UID from new data is prioritized to handle re-authentication scenarios
                if (newData.uid) {
                    updatedData.uid = newData.uid;
                }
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
