"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Home,
  Menu,
  Plus,
  Bookmark,
  User as UserIcon,
  LogOut,
  Loader2,
  Search,
  ArrowLeft,
  Edit,
} from "lucide-react";
import Logo from "@/components/logo";
import { cn } from "@/lib/utils";
import { useUser } from "@/firebase/auth/use-user";
import { useAuth } from "@/firebase";
import { useAuthUser } from "@/firebase/provider";

const sidebarNavItems = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/upload", icon: Plus, label: "Upload Notes" },
  { href: "/saved", icon: Bookmark, label: "Saved Notes" },
  { href: "/profile", icon: UserIcon, label: "Profile" },
];

const bottomNavItems = [
    { href: "/dashboard", icon: Home, label: "Home" },
    { href: "/search", icon: Search, label: "Search" },
    { href: "/upload", icon: Plus, label: "Upload" },
    { href: "/profile", icon: UserIcon, label: "Profile" },
]

export default function DashboardLayout({
  children,
  showBackButton = false,
}: {
  children: React.ReactNode;
  showBackButton?: boolean;
}) {
  const pathname = usePathname();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    if (auth) {
      await auth.signOut();
    }
    router.push('/');
  };

  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (!isUserLoading && user && !user.name && pathname !== '/onboarding') {
        // If user is logged in but has no name, they need to onboard
        router.push('/onboarding');
    }
  }, [user, isUserLoading, router, pathname]);

  const NavLink = ({ href, icon: Icon, label }: typeof sidebarNavItems[0]) => (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
        pathname === href && "bg-muted text-primary"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );

  const BottomNavLink = ({ href, icon: Icon, label }: typeof bottomNavItems[0]) => {
    const isActive = pathname === href;
    return (
        <Link
            href={href}
            className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-md transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
            )}
        >
            <Icon className="h-6 w-6" />
            <span className="text-xs font-medium">{label}</span>
        </Link>
    );
  };

  const navContent = (
    <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
      {sidebarNavItems.map((item) => (
        <NavLink key={item.href} {...item} />
      ))}
    </nav>
  );

  if (isUserLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Logo />
          </div>
          <div className="flex-1">
            {navContent}
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <SheetHeader>
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              </SheetHeader>
              <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6 -mx-6 mb-2">
                <Logo />
              </div>
              {navContent}
            </SheetContent>
          </Sheet>
          {showBackButton && (
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
                  <ArrowLeft className="h-5 w-5" />
                  <span className="sr-only">Go back</span>
              </Button>
          )}
          <div className="w-full flex-1" />
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full">
                  <Avatar className="h-8 w-8">
                      <AvatarImage src={user.photoURL || undefined} alt={user.name} />
                      <AvatarFallback>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                  </Avatar>
                  <span className="sr-only">Toggle user menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user.name || "User"}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile"><UserIcon className="mr-2 h-4 w-4" />Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile/edit"><Edit className="mr-2 h-4 w-4" />Edit Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background pb-24 md:pb-6">
          {children}
        </main>
         <nav className="fixed bottom-0 left-0 right-0 z-10 border-t bg-card p-2 md:hidden">
            <div className="grid h-full max-w-lg grid-cols-4 mx-auto font-medium">
                {bottomNavItems.map(item => (
                    <BottomNavLink key={item.href} {...item} />
                ))}
            </div>
        </nav>
      </div>
    </div>
  );
}
