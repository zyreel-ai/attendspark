
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { doc, updateDoc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck } from 'lucide-react';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';

async function generateAndExportKeyPair() {
    const keyPair = await window.crypto.subtle.generateKey(
        {
            name: "ECDSA",
            namedCurve: "P-256",
        },
        true,
        ["sign", "verify"]
    );

    // Export the public key to JWK format to send to the server
    const publicKeyJwk = await window.crypto.subtle.exportKey("jwk", keyPair.publicKey);

    // Store the private key securely in IndexedDB
    // NOTE: In a real production app, you might use a library to handle IndexedDB interactions more robustly.
    return new Promise<{ publicKeyJwk: JsonWebKey, privateKey: CryptoKey }>((resolve, reject) => {
        const request = indexedDB.open("AttendSparkDB", 1);

        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains('cryptoKeys')) {
                db.createObjectStore('cryptoKeys');
            }
        };

        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction('cryptoKeys', 'readwrite');
            const store = transaction.objectStore('cryptoKeys');
            store.put(keyPair.privateKey, 'devicePrivateKey');
            
            transaction.oncomplete = () => {
                resolve({ publicKeyJwk, privateKey: keyPair.privateKey });
            };
            transaction.onerror = () => {
                reject(transaction.error);
            };
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

async function getPrivateKey(): Promise<CryptoKey | null> {
     return new Promise((resolve, reject) => {
        const request = indexedDB.open("AttendSparkDB", 1);
        request.onsuccess = () => {
            const db = request.result;
             if (!db.objectStoreNames.contains('cryptoKeys')) {
                resolve(null);
                return;
            }
            const transaction = db.transaction('cryptoKeys', 'readonly');
            const store = transaction.objectStore('cryptoKeys');
            const getRequest = store.get('devicePrivateKey');
            
            getRequest.onsuccess = () => {
                resolve(getRequest.result || null);
            };
            getRequest.onerror = () => {
                 reject(getRequest.error);
            }
        };
        request.onerror = () => {
            reject(request.error);
        }
    });
}


async function signNonce(privateKey: CryptoKey, nonce: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(nonce);
    const signatureBuffer = await window.crypto.subtle.sign(
        {
            name: "ECDSA",
            hash: { name: "SHA-256" },
        },
        privateKey,
        data
    );
    // Convert ArrayBuffer to Base64 string to send to server
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(signatureBuffer))));
}


export default function DeviceOnboardingPage() {
    const router = useRouter();
    const { user } = useAuth();
    const firestore = useFirestore();
    const functions = getFunctions();

    const [isLoading, setIsLoading] = useState(false);
    const [statusText, setStatusText] = useState("Preparing to secure your device...");

    const handleBindDevice = async () => {
        if (!user || !firestore) {
            toast.error("User not authenticated. Please log in again.");
            router.push('/login');
            return;
        }

        setIsLoading(true);

        try {
            // Step 1: Generate a unique ID for this device
            setStatusText("Generating device identity...");
            const deviceId = localStorage.getItem('deviceId') || uuidv4();
            localStorage.setItem('deviceId', deviceId);

            // Step 2: Generate cryptographic key pair
            setStatusText("Creating secure keys...");
            const { publicKeyJwk, privateKey } = await generateAndExportKeyPair();

            // Step 3: Request a challenge (nonce) from the server
            setStatusText("Requesting server challenge...");
            const requestNonce = httpsCallable(functions, 'requestDeviceNonce');
            const nonceResult: any = await requestNonce({ deviceId });
            const { nonce } = nonceResult.data;

            // Step 4: Sign the nonce with the private key
            setStatusText("Signing challenge...");
            const signatureBase64 = await signNonce(privateKey, nonce);

            // Step 5: Register the device with the server
            setStatusText("Registering device with server...");
            const platformFingerprint = await getDeviceFingerprint();
            const registerDevice = httpsCallable(functions, 'registerDevice');
            await registerDevice({
                deviceId,
                publicKeyJwkOrPem: publicKeyJwk,
                signatureBase64,
                platform: 'web',
                model: navigator.userAgent,
                appVersion: '1.0.0', // Replace with your actual app version
                metadata: {
                    fingerprint: platformFingerprint
                }
            });

            // Step 6: Update the user's local profile state
            setStatusText("Finalizing setup...");
            const userDocRef = doc(firestore, 'users', user.uid);
            await updateDoc(userDocRef, { deviceBound: true });

            localStorage.setItem('deviceBound', 'true');
            toast.success("Device successfully bound!", {
                description: "Your account is now secure on this device."
            });
            
            router.push('/student/dashboard');

        } catch (error: any) {
            console.error("Device binding failed:", error);
            toast.error("Device binding failed.", {
                description: error.message || "An unknown error occurred. Please try again."
            });
            setIsLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md animate-fadeIn">
                <CardHeader className="text-center">
                    <div className="flex justify-center mb-4">
                        <ShieldCheck className="h-12 w-12 text-primary" />
                    </div>
                    <CardTitle>Secure Your Device</CardTitle>
                    <CardDescription>
                        To ensure security, you need to bind this device to your account. This is a one-time setup per device.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                    <p className="text-sm text-muted-foreground mb-6">
                        This process creates a unique cryptographic key on your device that proves your identity for attendance, preventing others from using your account.
                    </p>
                    <Button onClick={handleBindDevice} disabled={isLoading} className="w-full">
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {statusText}
                            </>
                        ) : "Bind This Device"}
                    </Button>
                </CardContent>
            </Card>
        </main>
    );
}
