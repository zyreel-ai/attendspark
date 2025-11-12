'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import {
  FileText,
  User,
  Medal,
  UploadCloud,
  Search,
  Download,
  File as FileIcon,
} from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { Label } from '@/components/ui/label';

type Document = {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
};

type DocumentCategory = {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  documents: Document[];
};

const initialDocumentCategories: DocumentCategory[] = [
  {
    id: 'academic',
    title: 'Academic Documents',
    description: 'Marksheets, transcripts, and academic records.',
    icon: FileText,
    documents: [
      {
        id: 'doc1',
        name: 'Semester_3_Marksheet.pdf',
        type: 'application/pdf',
        size: 524288,
        uploadedAt: '2023-11-15',
      },
      {
        id: 'doc2',
        name: '12th_Grade_Certificate.pdf',
        type: 'application/pdf',
        size: 716800,
        uploadedAt: '2023-01-20',
      },
    ],
  },
  {
    id: 'personal',
    title: 'Personal IDs',
    description: 'Government-issued identification cards.',
    icon: User,
    documents: [
      {
        id: 'doc3',
        name: 'Aadhaar_Card_Scan.jpg',
        type: 'image/jpeg',
        size: 1228800,
        uploadedAt: '2023-01-10',
      },
      {
        id: 'doc4',
        name: 'Passport_Scan.pdf',
        type: 'application/pdf',
        size: 2048000,
        uploadedAt: '2023-02-01',
      },
    ],
  },
  {
    id: 'achievements',
    title: 'Certificates & Achievements',
    description: 'Course completions, awards, and recognitions.',
    icon: Medal,
    documents: [
      {
        id: 'doc5',
        name: 'React_Course_Certificate.pdf',
        type: 'application/pdf',
        size: 307200,
        uploadedAt: '2024-03-22',
      },
    ],
  },
];

export default function StudentDocumentsPage() {
  const [documentCategories, setDocumentCategories] = useState<DocumentCategory[]>(initialDocumentCategories);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const filteredCategories = useMemo(() => {
    if (!searchTerm) {
      return documentCategories;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return documentCategories
      .map(category => {
        const filteredDocs = category.documents.filter(doc =>
          doc.name.toLowerCase().includes(lowercasedFilter)
        );
        return { ...category, documents: filteredDocs };
      })
      .filter(category => category.documents.length > 0);
  }, [searchTerm, documentCategories]);

  const handleFileUpload = () => {
    if (!selectedFile || !uploadCategory) {
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: 'Please select a category and a file.',
      });
      return;
    }

    const newDocument: Document = {
      id: `doc-${Date.now()}`,
      name: selectedFile.name,
      type: selectedFile.type,
      size: selectedFile.size,
      uploadedAt: new Date().toISOString().split('T')[0],
    };

    setDocumentCategories(prevCategories =>
      prevCategories.map(cat =>
        cat.id === uploadCategory
          ? { ...cat, documents: [...cat.documents, newDocument] }
          : cat
      )
    );

    toast({
      title: 'Upload Successful',
      description: `${selectedFile.name} has been added to your SparkLocker.`,
    });

    // Reset state and close dialog
    setIsUploadDialogOpen(false);
    setSelectedFile(null);
    setUploadCategory('');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <DashboardLayout allowedRoles={['student']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">SparkLocker</h2>
            <p className="text-muted-foreground">
              Your personal, secure digital vault for all important documents.
            </p>
          </div>
          <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UploadCloud className="mr-2 h-4 w-4" />
                Upload New Document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload a New Document</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="category" className="text-right">Category</Label>
                  <Select onValueChange={setUploadCategory} value={uploadCategory}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                        {initialDocumentCategories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.title}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="file-upload" className="text-right">File</Label>
                  <Input 
                    id="file-upload" 
                    type="file" 
                    className="col-span-3" 
                    onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Cancel</Button>
                </DialogClose>
                <Button type="button" onClick={handleFileUpload}>Upload</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search for a document..."
            className="w-full pl-10"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="space-y-4">
          {filteredCategories.map(category => (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <category.icon className="h-5 w-5" />
                  <span>{category.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {category.documents.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center gap-3">
                        <FileIcon className="h-6 w-6 text-primary" />
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Uploaded on {doc.uploadedAt} • {formatFileSize(doc.size)}
                          </p>
                        </div>
                      </div>
                       {/* In a real app, this would trigger a secure download from Firebase Storage */}
                      <Button variant="ghost" size="icon" onClick={() => toast({ title: "Simulating Download...", description: `Downloading ${doc.name}` })}>
                        <Download className="h-5 w-5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
           {filteredCategories.length === 0 && (
                <div className="text-center text-muted-foreground py-10">
                    <p>No documents found for "{searchTerm}".</p>
                </div>
            )}
        </div>
      </div>
    </DashboardLayout>
  );
}
