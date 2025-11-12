'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { type NavItem } from '@/config/nav';

interface DashboardBottomNavProps {
  items: NavItem[];
}

export function DashboardBottomNav({ items }: DashboardBottomNavProps) {
  const pathname = usePathname();

  if (!items?.length) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 z-50 w-full h-16 border-t bg-background md:hidden">
      <div className="grid h-full max-w-lg grid-cols-5 mx-auto font-medium">
        {items.map((item, index) => {
           const isActive = pathname === item.href || (item.matchPaths && item.matchPaths.some(p => pathname.startsWith(p)));
          return (
            <Link
              key={index}
              href={item.disabled ? '#' : item.href}
              className={cn(
                'inline-flex flex-col items-center justify-center px-5 hover:bg-muted group',
                item.disabled && 'cursor-not-allowed opacity-80'
              )}
            >
              <item.icon
                className={cn(
                  'w-6 h-6 mb-1 text-muted-foreground group-hover:text-primary transition-transform',
                  isActive && 'text-primary scale-110',
                )}
              />
              <span className={cn(
                  "text-xs text-muted-foreground group-hover:text-primary",
                  isActive && "text-primary"
              )}>
                {item.title}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
