'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NoteSearch } from "./note-search";
import { UserSearch } from "./user-search";
import { useSearchParams } from "next/navigation";


export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'notes';

  return (
    <DashboardLayout>
      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="notes">Search Notes</TabsTrigger>
          <TabsTrigger value="users">Find Friends</TabsTrigger>
        </TabsList>
        <TabsContent value="notes">
            <NoteSearch />
        </TabsContent>
        <TabsContent value="users">
            <UserSearch />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
