'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface GeofenceContextType {
  isGeofenceEnabled: boolean;
  toggleGeofence: () => void;
  location: { latitude: number; longitude: number } | null;
  error: string | null;
}

const GeofenceContext = createContext<GeofenceContextType | undefined>(undefined);

export function GeofenceProvider({ children }: { children: ReactNode }) {
  const [isGeofenceEnabled, setIsGeofenceEnabled] = useState(true);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let watchId: number;

    if (isGeofenceEnabled) {
      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser.');
        return;
      }
      
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setError(null);
        },
        (err) => {
          setError(`Geolocation error: ${err.message}`);
          setLocation(null);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
        setLocation(null);
        setError(null);
    }

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isGeofenceEnabled]);

  const toggleGeofence = () => {
    setIsGeofenceEnabled(prev => !prev);
  };

  const value = {
    isGeofenceEnabled,
    toggleGeofence,
    location,
    error,
  };

  return <GeofenceContext.Provider value={value}>{children}</GeofenceContext.Provider>;
}

export function useGeofence() {
  const context = useContext(GeofenceContext);
  if (context === undefined) {
    throw new Error('useGeofence must be used within a GeofenceProvider');
  }
  return context;
}
