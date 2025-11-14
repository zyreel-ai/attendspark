'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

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

// Create the context
const AdminOnboardingContext = createContext<AdminOnboardingContextType | undefined>(undefined);

// Create the provider component
export const AdminOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [formData, setFormData] = useState<AdminFormData>(initialState);

    const updateFormData = (newData: Partial<AdminFormData>) => {
        setFormData(prevData => ({ ...prevData, ...newData }));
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
