
'use client';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Class } from '@/app/admin/timetable/page';
import { daysOfWeek } from '@/app/admin/timetable/page';
import { toast } from 'sonner';

interface User {
    id: string;
    name: string;
}

interface ClassFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  classData: Class | null;
  faculty: User[];
  isFacultyLoading: boolean;
  onSave: (classData: Omit<Class, 'id' | 'archived'>) => void;
}

export function ClassFormDialog({ 
    isOpen, 
    onOpenChange, 
    classData, 
    faculty,
    isFacultyLoading,
    onSave 
}: ClassFormDialogProps) {
  const [subject, setSubject] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [mode, setMode] = useState<Class['mode']>('qr+ultrasonic');
  const [room, setRoom] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [department, setDepartment] = useState('');

  const isEditing = !!classData;

  useEffect(() => {
    if (isOpen && classData) {
      setSubject(classData.subject);
      setCourseCode(classData.courseCode);
      setFacultyId(classData.facultyId);
      setDayOfWeek(classData.dayOfWeek);
      setStartTime(classData.startTime);
      setEndTime(classData.endTime);
      setMode(classData.mode || 'qr+ultrasonic');
      setRoom(classData.room || '');
      setYear(classData.year || '');
      setSection(classData.section || '');
      setDepartment(classData.department || '');
    } else if (isOpen) {
      // Reset for new class
      setSubject('');
      setCourseCode('');
      setFacultyId('');
      setDayOfWeek('');
      setStartTime('');
      setEndTime('');
      setMode('qr+ultrasonic');
      setRoom('');
      setYear('');
      setSection('');
      setDepartment('');
    }
  }, [isOpen, classData]);

  const handleSaveClick = () => {
    // Basic validation
    if (!subject || !courseCode || !facultyId || !dayOfWeek || !startTime || !endTime || !mode || !department || !year || !section) {
        toast.error("Please fill out all required fields.");
        return;
    }
    if (endTime <= startTime) {
        toast.error("End time must be after start time.");
        return;
    }

    const selectedFaculty = faculty?.find(f => f.id === facultyId);
    if (!selectedFaculty) {
        toast.error("Selected faculty not found.");
        return;
    }

    onSave({
        subject,
        courseCode,
        facultyId,
        facultyName: selectedFaculty.name,
        dayOfWeek,
        startTime,
        endTime,
        mode,
        room,
        year,
        section,
        department,
    });
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Class' : 'Add New Class'}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the class details below." : "Enter details for the new class."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
            <div className="space-y-2">
                <Label htmlFor="subject">Subject Name *</Label>
                <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g., Computer Networks" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="courseCode">Course Code *</Label>
                <Input id="courseCode" value={courseCode} onChange={e => setCourseCode(e.target.value)} placeholder="e.g., CS-301" />
            </div>
             <div className="space-y-2">
                <Label htmlFor="faculty">Faculty *</Label>
                <Select onValueChange={setFacultyId} value={facultyId}>
                    <SelectTrigger id="faculty"><SelectValue placeholder="Select Faculty" /></SelectTrigger>
                    <SelectContent>
                        {isFacultyLoading ? <SelectItem disabled value="loading">Loading...</SelectItem> : faculty?.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="department">Department *</Label>
                  <Input id="department" value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g., Computer Science" />
              </div>
               <div className="space-y-2">
                  <Label htmlFor="year">Year *</Label>
                  <Input id="year" value={year} onChange={e => setYear(e.target.value)} placeholder="e.g., 3rd" />
              </div>
            </div>
             <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="section">Section *</Label>
                  <Input id="section" value={section} onChange={e => setSection(e.target.value)} placeholder="e.g., A" />
              </div>
               <div className="space-y-2">
                  <Label htmlFor="room">Room</Label>
                  <Input id="room" value={room} onChange={e => setRoom(e.target.value)} placeholder="e.g., D-201" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="day">Day of Week *</Label>
                  <Select onValueChange={setDayOfWeek} value={dayOfWeek}>
                      <SelectTrigger id="day"><SelectValue placeholder="Select Day" /></SelectTrigger>
                      <SelectContent>
                          {daysOfWeek.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="mode">Attendance Mode *</Label>
                   <Select onValueChange={(v) => setMode(v as Class['mode'])} value={mode}>
                      <SelectTrigger id="mode"><SelectValue placeholder="Select Mode" /></SelectTrigger>
                      <SelectContent>
                          <SelectItem value="qr-only">QR Only</SelectItem>
                          <SelectItem value="ultrasonic-only">Ultrasonic Only</SelectItem>
                          <SelectItem value="qr+ultrasonic">Hybrid (QR + Ultrasonic)</SelectItem>
                      </SelectContent>
                  </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="start-time">Start Time *</Label>
                    <Input id="start-time" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="end-time">End Time *</Label>
                    <Input id="end-time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                </div>
            </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleSaveClick}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
