
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore } from '@/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { doc, updateDoc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck } from 'lucide-react';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';

/**
 * A robust, promise-based wrapper for IndexedDB operations.
 * This ensures that key generation and storage happen in a single, reliable transaction.
 * @returns A promise that resolves with the public key JWK and the private key.
 */
function generateAndStoreKeys(): Promise<{ publicKeyJwk: JsonWebKey, privateKey: CryptoKey }> {
    return new Promise((resolve, reject) => {
        let keyPair: CryptoKeyPair;

        window.crypto.subtle.generateKey(
            { name: "ECDSA", namedCurve: "P-256" },
            true,
            ["sign", "verify"]
        ).then(pair => {
            keyPair = pair;
            return window.crypto.subtle.exportKey("jwk", keyPair.publicKey);
        }).then(jwk => {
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
                    resolve({ publicKeyJwk: jwk, privateKey: keyPair.privateKey! });
                };
                transaction.onerror = () => {
                    reject(transaction.error);
                };
            };
            request.onerror = () => reject(request.error);
        }).catch(reject);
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
    const { user } = useUser();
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

            // Step 2: Generate and store cryptographic key pair using the new robust function
            setStatusText("Creating secure keys...");
            const { publicKeyJwk, privateKey } = await generateAndStoreKeys();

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
            
            // Do not redirect here, AuthGuard will handle it on the next render cycle.
            // This allows the useDoc hook in AuthGuard to get the latest profile state.
            router.refresh();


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
