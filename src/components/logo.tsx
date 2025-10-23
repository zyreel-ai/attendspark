import { NotebookText } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const Logo = ({ className }: { className?: string }) => {
  return (
    <Link href="/" className={cn("flex items-center gap-2 text-xl font-bold font-headline text-foreground", className)}>
      <NotebookText className="h-6 w-6 text-primary" />
      <span>NoteShare</span>
    </Link>
  );
};

export default Logo;

    