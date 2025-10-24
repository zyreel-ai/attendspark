'use client';

import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search as SearchIcon, Users, GraduationCap } from "lucide-react";
import React from "react";
import { useFirestore, useUser } from "@/firebase";
import { collection, query, getDocs } from "firebase/firestore";
import type { UserProfile } from "@/firebase/auth/use-user";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";

export function UserSearch() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [searchTerm, setSearchTerm] = React.useState(initialQuery);
  const [users, setUsers] = React.useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const firestore = useFirestore();
  const { user: currentUser } = useUser();

  const handleSearch = React.useCallback(async (term: string) => {
    if (!firestore || !term) {
      setUsers([]);
      return;
    }
    setIsLoading(true);
    try {
      const usersRef = collection(firestore, 'users');
      const searchTermLower = term.toLowerCase();

      // This is a basic search. In a real app, you would use a more robust search solution.
      const allUsersSnapshot = await getDocs(usersRef);
      const results: UserProfile[] = [];
      allUsersSnapshot.forEach(doc => {
          const userData = { id: doc.id, ...doc.data() } as UserProfile;
          const nameMatch = userData.name?.toLowerCase().includes(searchTermLower);
          const emailMatch = userData.email?.toLowerCase().includes(searchTermLower);
          // Exclude the current user from search results
          if (userData.id !== currentUser?.id && (nameMatch || emailMatch)) {
              results.push(userData);
          }
      });
      
      setUsers(results);

    } catch (error) {
      console.error("Error searching users: ", error);
    } finally {
      setIsLoading(false);
    }
  }, [firestore, currentUser]);


  React.useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, firestore]);

  const onSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      handleSearch(searchTerm);
  }

  return (
    <div className="flex flex-col gap-4 mt-4">
      <div className="relative">
        <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4 sr-only">Find Friends</h1>
        <form onSubmit={onSearchSubmit} className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search for users by name or email..."
            className="w-full rounded-lg pl-10 h-11 shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md h-9">
            Search
          </Button>
        </form>
      </div>
      
      {isLoading ? (
          <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      ) : searchTerm && users.length > 0 ? (
          <div>
              <p className="text-muted-foreground mb-4">Found {users.length} user(s) for &quot;{searchTerm}&quot;</p>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {users.map((user) => (
                    <Link key={user.id} href={`/profile/${user.id}`}>
                      <Card className="hover:shadow-md transition-shadow h-full">
                          <CardContent className="p-4 flex items-center gap-4">
                              <Avatar className="h-16 w-16">
                                  <AvatarImage src={user.photoURL || undefined} alt={user.name} />
                                  <AvatarFallback className="text-2xl">{user.name?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                  <h3 className="font-bold text-lg">{user.name}</h3>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><GraduationCap className="h-4 w-4" /> {user.college || 'University not specified'}</p>
                              </div>
                          </CardContent>
                      </Card>
                    </Link>
                  ))}
              </div>
          </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-8 py-24">
          <div className="flex flex-col items-center gap-1 text-center">
            <Users className="h-12 w-12 text-muted-foreground" />
            <h3 className="text-2xl font-bold tracking-tight">
              {searchTerm ? "No users found" : "Find your friends"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {searchTerm ? "Try a different name or email." : "Enter a name or email to find other users."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
