import DashboardLayout from "@/components/layout/dashboard-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { mockNotes, mockUser } from "@/lib/placeholder-data";
import { Upload, Bookmark, Calendar, Edit, LogOut } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
    const userUploads = mockNotes.filter(note => note.uploader.name === "Alex Doe" || note.uploader.name === "Jane Smith").slice(0, 3);

  return (
    <DashboardLayout>
      <div className="w-full">
        <Card className="mb-8">
            <CardContent className="p-6">
                 <div className="flex flex-col md:flex-row items-center gap-6">
                    <Avatar className="h-24 w-24 border-4 border-primary">
                        <AvatarImage src={mockUser.avatarUrl} alt={mockUser.name} data-ai-hint={mockUser.imageHint} />
                        <AvatarFallback className="text-3xl">{mockUser.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-3xl font-bold font-headline">{mockUser.name}</h1>
                        <p className="text-muted-foreground">{mockUser.college}</p>
                        <div className="flex items-center justify-center md:justify-start gap-2 mt-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>Joined on {new Date(mockUser.joinedDate).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div className="flex gap-2">
                         <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Edit Profile</Button>
                         <Button variant="destructive" asChild><Link href="/"><LogOut className="mr-2 h-4 w-4" /> Logout</Link></Button>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Notes Uploaded</CardTitle>
                    <Upload className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">12</div>
                    <p className="text-xs text-muted-foreground">+2 this month</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Saved Notes</CardTitle>
                    <Bookmark className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">28</div>
                    <p className="text-xs text-muted-foreground">You have 5 unread notes</p>
                </CardContent>
            </Card>
        </div>

        <div>
            <h2 className="text-2xl font-bold font-headline mb-4">My Uploaded Notes</h2>
            <Card>
                <CardContent className="p-0">
                    <div className="divide-y">
                        {userUploads.map((note) => (
                             <div key={note.id} className="flex items-center justify-between p-4 hover:bg-muted/50">
                                <div>
                                    <Link href={`/notes/${note.id}`} className="font-semibold hover:underline">{note.title}</Link>
                                    <p className="text-sm text-muted-foreground">{note.subject} - Uploaded on {note.uploadDate}</p>
                                </div>
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={`/notes/${note.id}`}>View</Link>
                                </Button>
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>

      </div>
    </DashboardLayout>
  );
}

    