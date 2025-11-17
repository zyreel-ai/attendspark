'use client';

// This component renders a single, persistent, but visually hidden
// container for the reCAPTCHA widget. By ensuring the element is always in the DOM
// during the app's lifecycle, we prevent the "reCAPTCHA client element has been removed"
// error that occurs when React unmounts the container during navigation or re-renders.
export default function RecaptchaContainer() {
    return (
        <div 
            id="recaptcha-container"
            // This style ensures it's in the DOM but not visible and doesn't affect layout.
            style={{
                position: 'fixed',
                bottom: 0,
                right: 0,
                zIndex: -1, // Behind everything
                opacity: 0,
                width: 0,
                height: 0,
                overflow: 'hidden',
            }}
        ></div>
    );
}
