import { Home, Calendar, QrCode, MessageSquare, User } from "lucide-react";

export interface NavItem {
    title: string;
    href: string;
    icon: React.ElementType;
    disabled?: boolean;
    matchPaths?: string[];
  }
  
  export const studentNavItems: NavItem[] = [
    {
      title: "Home",
      href: "/student/dashboard",
      icon: Home,
      matchPaths: ["/student/dashboard"],
    },
    {
      title: "Schedule",
      href: "/student/schedule",
      icon: Calendar,
    },
    {
      title: "Scanner",
      href: "/student/scan-qr",
      icon: QrCode,
      matchPaths: ["/student/scan-qr", "/student/scan-qr/confirm-attendance", "/student/scan-qr/status"],
    },
    {
      title: "Chats",
      href: "/student/chats",
      icon: MessageSquare,
    },
    {
      title: "Profile",
      href: "/student/profile",
      icon: User,
    },
  ];
  
