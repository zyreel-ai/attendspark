'use client';
import { useState } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  useFirestore,
  useCollection,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Trash2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface Geofence {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export default function GeofencingHub() {
  const firestore = useFirestore();
  const router = useRouter();
  const geofencesRef = collection(firestore, 'geofences');
  const {
    data: geofences,
    isLoading,
    error,
  } = useCollection<Geofence>(geofencesRef);

  const [selectedGeofence, setSelectedGeofence] = useState<Geofence | null>(null);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneRadius, setNewZoneRadius] = useState(30);
  const [newZonePosition, setNewZonePosition] = useState({
    lat: 37.7749,
    lng: -122.4194,
  });

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      setNewZonePosition({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    }
  };

  const handleSaveZone = () => {
    if (!newZoneName) {
      alert('Please enter a name for the zone.');
      return;
    }
    const geofenceData = {
      name: newZoneName,
      latitude: newZonePosition.lat,
      longitude: newZonePosition.lng,
      radius: newZoneRadius,
    };
    if (selectedGeofence) {
      const docRef = doc(firestore, 'geofences', selectedGeofence.id);
      updateDocumentNonBlocking(docRef, geofenceData);
    } else {
      addDocumentNonBlocking(geofencesRef, geofenceData);
    }
    setNewZoneName('');
    setSelectedGeofence(null);
  };

  const handleSelectZone = (geofence: Geofence) => {
    setSelectedGeofence(geofence);
    setNewZoneName(geofence.name);
    setNewZoneRadius(geofence.radius);
    setNewZonePosition({ lat: geofence.latitude, lng: geofence.longitude });
  };
  
  const handleDeleteZone = (id: string) => {
    if (confirm('Are you sure you want to delete this zone?')) {
        const docRef = doc(firestore, 'geofences', id);
        deleteDocumentNonBlocking(docRef);
        if (selectedGeofence?.id === id) {
            setSelectedGeofence(null);
            setNewZoneName('');
        }
    }
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return <div className="p-4">Google Maps API Key is missing. Please configure it in your environment variables as NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.</div>;
  }

  return (
    <APIProvider apiKey={apiKey}>
      <div className="flex min-h-screen w-full flex-col">
        <Header />
         <main className="grid flex-1 gap-4 overflow-auto p-4 md:grid-cols-3 lg:grid-cols-4">
           <div className="col-span-full mb-4">
             <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
            </Button>
           </div>
          <div className="flex flex-col gap-4 md:col-span-1 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Create/Edit Zone</CardTitle>
                <CardDescription>
                  Click on the map to place a zone or select an existing one to edit.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="zone-name">Zone Name</Label>
                  <Input
                    id="zone-name"
                    value={newZoneName}
                    onChange={(e) => setNewZoneName(e.target.value)}
                    placeholder="e.g., Classroom A-101"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zone-radius">Radius (meters)</Label>
                  <Input
                    id="zone-radius"
                    type="number"
                    value={newZoneRadius}
                    onChange={(e) => setNewZoneRadius(Number(e.target.value))}
                  />
                </div>
                <Button onClick={handleSaveZone} className="w-full">
                  {selectedGeofence ? 'Update Zone' : 'Save New Zone'}
                </Button>
                 {selectedGeofence && (
                    <Button onClick={() => setSelectedGeofence(null)} className="w-full" variant="outline">
                        Cancel Edit
                    </Button>
                )}
              </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Existing Zones</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {isLoading && <p>Loading zones...</p>}
                    {error && <p className="text-red-500">Error loading zones.</p>}
                    <div className="max-h-60 overflow-y-auto">
                        {geofences?.map(g => (
                             <div key={g.id} className="flex items-center justify-between rounded-md p-2 hover:bg-muted">
                                <button onClick={() => handleSelectZone(g)} className="flex-grow text-left">
                                    <p>{g.name}</p>
                                    <p className="text-xs text-muted-foreground">Radius: {g.radius}m</p>
                                </button>
                                <Button variant="ghost" size="icon" onClick={() => handleDeleteZone(g.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
          </div>

          <div className="relative md:col-span-2 lg:col-span-3">
            <Map
              mapId={'bf51a910020fa25a'}
              style={{ width: '100%', height: '100%', minHeight: '500px' }}
              defaultCenter={newZonePosition}
              defaultZoom={15}
              gestureHandling={'greedy'}
              onClick={handleMapClick}
            >
                {geofences?.map((geofence) => (
                    <AdvancedMarker
                        key={geofence.id}
                        position={{ lat: geofence.latitude, lng: geofence.longitude }}
                        onClick={() => handleSelectZone(geofence)}
                    >
                        <Pin />
                    </AdvancedMarker>
                ))}
                 <AdvancedMarker
                    position={newZonePosition}
                 >
                    <div style={{
                        width: `${newZoneRadius*2}px`, 
                        height: `${newZoneRadius*2}px`,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(76, 175, 80, 0.3)',
                        border: '2px solid rgba(76, 175, 80, 0.8)',
                        transform: 'translate(-50%, -50%)',
                    }} />
                </AdvancedMarker>
            </Map>
          </div>
        </main>
      </div>
    </APIProvider>
  );
}
