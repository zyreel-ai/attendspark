'use client';
import React, { createContext, useState, useContext, ReactNode } from 'react';

// Define the shape of the form data
interface AdminFormData {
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
                    const parsed = JSON.parse(savedData);
                    // Don't persist sensitive linking data on page reload for security.
                    delete parsed.verificationId;
                    delete parsed.otp;
                    return parsed;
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
