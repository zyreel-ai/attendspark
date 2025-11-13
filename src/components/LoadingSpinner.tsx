'use client';

export default function LoadingSpinner() {
    return (
        <div className="flex flex-col items-center justify-center gap-2">
            <div
                className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"
                role="status"
            >
            </div>
            <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
    );
}
