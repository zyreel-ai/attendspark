"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { summarizeUploadedNotes } from "@/ai/flows/summarize-uploaded-notes";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, FileText, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Separator } from "./ui/separator";

const formSchema = z.object({
  subject: z.string().min(2, "Subject must be at least 2 characters."),
  semester: z.coerce.number().min(1, "Semester must be at least 1.").max(10, "Semester can be at most 10."),
  description: z.string().min(10, "Description must be at least 10 characters.").max(200, "Description must be at most 200 characters."),
  file: z.any().refine((files) => files?.length === 1, "File is required."),
});

export default function UploadForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subject: "",
      semester: 1,
      description: "",
    },
  });
  
  const fileRef = form.register("file");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setSummary(null);

    const file = values.file[0];
    if (!file) {
      toast({ title: "Error", description: "No file selected.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }
    
    // In a real app, you would read the content of the PDF or image file.
    // For this demo, we'll use a hardcoded string to simulate file content
    // as reading PDF/image content on the client is complex.
    const mockFileContent = `
        This document covers the basics of Linear Algebra.
        Key concepts include vectors, matrices, and determinants.
        A key formula is the determinant of a 2x2 matrix:
        det(A) = ad - bc for A = [[a, b], [c, d]]
        
        Example code snippet in Python:
        
        import numpy as np
        
        def calculate_determinant(matrix):
          return np.linalg.det(matrix)
    `;

    try {
      const result = await summarizeUploadedNotes({ noteContent: mockFileContent });
      setSummary(result.summary);
      toast({
        title: "Success!",
        description: "Your note has been uploaded and summarized.",
        variant: "default",
        className: "bg-green-500 text-white",
      });
      form.reset();
    } catch (error) {
      console.error("Summarization failed:", error);
      toast({
        title: "Summarization Error",
        description: "Could not summarize the note. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-3">
        <Card className="md:col-span-2">
            <CardHeader>
                <CardTitle>Upload New Note</CardTitle>
                <CardDescription>Fill in the details and choose a file to share with the community.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        <div className="grid md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="subject"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Subject Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. Computer Science" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="semester"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Semester</FormLabel>
                                    <FormControl>
                                        <Input type="number" min="1" max="10" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Short Description</FormLabel>
                            <FormControl>
                                <Textarea
                                placeholder="Briefly describe what these notes are about."
                                className="resize-none"
                                {...field}
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />

                        <FormField
                            control={form.control}
                            name="file"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Note File</FormLabel>
                                <FormControl>
                                    <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" {...fileRef} />
                                </FormControl>
                                <FormDescription>
                                    Upload a PDF, image, or Word document.
                                </FormDescription>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={isSubmitting} className="bg-accent hover:bg-accent/90 w-full sm:w-auto">
                        {isSubmitting ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Summarizing...</>
                        ) : (
                            <><Upload className="mr-2 h-4 w-4" /> Upload Note</>
                        )}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>

        <div className="md:col-span-1 space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary"/> AI Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    {isSubmitting && (
                         <div className="flex flex-col items-center justify-center text-center text-muted-foreground p-8">
                            <Loader2 className="h-8 w-8 animate-spin mb-4" />
                            <p className="font-semibold">Generating summary...</p>
                            <p className="text-sm">Our AI is analyzing your document.</p>
                        </div>
                    )}
                    {!isSubmitting && summary && (
                        <Alert>
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>Summary Complete!</AlertTitle>
                            <AlertDescription className="mt-2 text-sm text-foreground">{summary}</AlertDescription>
                        </Alert>
                    )}
                    {!isSubmitting && !summary && (
                        <div className="text-center text-muted-foreground p-8">
                            <p>Your note summary will appear here after you upload.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

    