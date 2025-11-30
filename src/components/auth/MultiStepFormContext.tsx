
'use client';

import React, { createContext, useState, useContext, ReactNode } from 'react';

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
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormDataState] = useState<FormData>({});

  const setFormData = (newData: Partial<FormData>) => {
    // Correctly merge new data with existing data
    setFormDataState(prev => ({ ...prev, ...newData }));
  };

  const nextStep = () => {
    setCurrentStep(prev => prev + 1);
  };
  
  const prevStep = () => {
    setCurrentStep(prev => (prev > 1 ? prev - 1 : 1));
  };

  const goToStep = (step: number) => {
    if (step > 0) {
        setCurrentStep(step);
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
