'use client';

import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
    className?: string;
}

export default function LoadingSpinner({ className }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div
        className={cn(
          "h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent",
          className
        )}
      />
    </div>
  );
}
