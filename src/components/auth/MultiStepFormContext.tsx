
'use client';

import React, { createContext, useState, useContext, ReactNode } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

interface FormData {
  [key: string]: any;
}

interface MultiStepFormContextProps {
  currentStep: number;
  formData: FormData;
  setFormData: (data: Partial<FormData>) => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
}

const MultiStepFormContext = createContext<MultiStepFormContextProps | undefined>(undefined);

export const MultiStepFormProvider = ({ children }: { children: ReactNode }) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  
  const initialStep = parseInt(searchParams.get('step') || '1', 10);
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [formData, setFormDataState] = useState<FormData>({});

  const setFormData = (newData: Partial<FormData>) => {
    setFormDataState(prev => ({...prev, ...newData}));
  };

  const updateUrl = (step: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('step', step.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const nextStep = () => {
    const next = currentStep + 1;
    setCurrentStep(next);
    // updateUrl(next);
  };
  
  const prevStep = () => {
    const prev = currentStep - 1;
    if (prev > 0) {
      setCurrentStep(prev);
    //   updateUrl(prev);
    }
  };

  const goToStep = (step: number) => {
    if (step > 0) {
        setCurrentStep(step);
        // updateUrl(step);
    }
  }

  return (
    <MultiStepFormContext.Provider value={{ currentStep, formData, setFormData, nextStep, prevStep, goToStep }}>
      {children}
    </MultiStepFormContext.Provider>
  );
};

export const useMultiStepForm = () => {
  const context = useContext(MultiStepFormContext);
  if (!context) {
    throw new Error('useMultiStepForm must be used within a MultiStepFormProvider');
  }
  return context;
};
