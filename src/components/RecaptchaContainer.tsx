'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

const authRoutes = [
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
];

export default function RecaptchaContainer() {
    const pathname = usePathname();

    const isAuthPage = useMemo(() => {
        return authRoutes.some(route => pathname.startsWith(route));
    }, [pathname]);

    if (!isAuthPage) {
        return null;
    }

    return <div id="recaptcha-container"></div>;
}
