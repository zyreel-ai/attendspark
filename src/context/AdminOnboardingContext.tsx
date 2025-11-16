'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

// Define the shape of the form data
interface AdminFormData {
    uid?: string;
    phoneNumber?: string;
    isPhoneVerified?: boolean;
    fullName?: string;
    email?: string;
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
}

// Define the context type
interface AdminOnboardingContextType {
    formData: AdminFormData;
    updateFormData: (newData: Partial<AdminFormData>) => void;
    resetFormData: () => void;
}

const LOCAL_STORAGE_KEY = 'admin-onboarding-form';


// Initial state for the form data
const initialState: AdminFormData = {
    role: 'admin',
};

// Create the context
const AdminOnboardingContext = createContext<AdminOnboardingContextType | undefined>(undefined);

// Create the provider component
export const AdminOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<AdminFormData>(() => {
        if (typeof window !== 'undefined') {
            const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (savedData) {
                try {
                    return JSON.parse(savedData);
                } catch (e) {
                    console.error("Failed to parse admin onboarding data from localStorage", e);
                }
            }
        }
        return initialState;
    });

    const updateFormData = (newData: Partial<AdminFormData>) => {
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
