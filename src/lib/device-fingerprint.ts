
'use client';

/**
 * Generates a basic, non-cryptographic hash from a string.
 * @param str The string to hash.
 * @returns A number representing the hash.
 */
function simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0; // Convert to 32bit integer
    }
    return hash;
}

/**
 * Generates a stable device fingerprint based on browser characteristics.
 * This is not foolproof but provides a reasonable level of uniqueness for
 * identifying a specific browser setup.
 * @returns A promise that resolves to a string fingerprint.
 */
export async function getDeviceFingerprint(): Promise<string> {
    if (typeof window === 'undefined') {
        return 'server-side';
    }

    const components: { [key: string]: any } = {
        userAgent: navigator.userAgent,
        language: navigator.language,
        platform: navigator.platform,
        hardwareConcurrency: navigator.hardwareConcurrency,
        deviceMemory: (navigator as any).deviceMemory || 'unknown',
        screenResolution: `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`,
        timezoneOffset: new Date().getTimezoneOffset(),
    };

    // Join all components into a single string
    const componentString = Object.keys(components)
        .sort()
        .map(key => components[key])
        .join('|');

    // Return a hash of the component string
    const hash = simpleHash(componentString);
    return hash.toString(16); // Convert to hexadecimal string
}

    