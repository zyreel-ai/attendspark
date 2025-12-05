
'use client';

// A simple hashing function
function x64hash(str: string): string {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0, ch; i < str.length; i++) {
        ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/**
 * Generates a stable device fingerprint based on various browser attributes.
 * This is not foolproof but provides a good level of uniqueness.
 */
export async function getDeviceFingerprint(): Promise<string> {
    return new Promise((resolve) => {
        const components: (string | number)[] = [];

        // Basic info
        components.push(navigator.userAgent);
        components.push(navigator.language);
        components.push(new Date().getTimezoneOffset());
        components.push(navigator.hardwareConcurrency);
        components.push(navigator.deviceMemory || 0);

        // Screen info
        components.push(window.screen.width + 'x' + window.screen.height);
        components.push(window.screen.colorDepth);
        
        // Canvas fingerprinting
        try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (ctx) {
                const txt = 'AttendSpark-Device-Fingerprint-v1.0';
                ctx.textBaseline = 'top';
                ctx.font = "14px 'Arial'";
                ctx.textBaseline = 'alphabetic';
                ctx.fillStyle = '#f60';
                ctx.fillRect(125, 1, 62, 20);
                ctx.fillStyle = '#069';
                ctx.fillText(txt, 2, 15);
                ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
                ctx.fillText(txt, 4, 17);
                components.push(canvas.toDataURL());
            }
        } catch (e) {
            // Ignore if canvas is blocked
        }

        // Use requestIdleCallback to avoid blocking the main thread
        if (window.requestIdleCallback) {
            window.requestIdleCallback(() => {
                resolve(x64hash(components.join('---')));
            });
        } else {
            setTimeout(() => {
                resolve(x64hash(components.join('---')));
            }, 50);
        }
    });
}
