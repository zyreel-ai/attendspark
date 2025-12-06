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
import type { Course } from '@/app/admin/courses/page';
import type { Room } from '@/app/admin/rooms/page';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface FacultyUser {
    id: string;
    name: string;
}

interface ClassFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  classData: Class | null;
  faculty: FacultyUser[];
  courses: Course[];
  rooms: Room[];
  onSave: (classData: Omit<Class, 'id' | 'archived'>) => void;
  isLoading?: boolean;
  isSaving?: boolean;
}

const INITIAL_STATE = {
  courseId: '',
  facultyId: '',
  roomId: '',
  dayOfWeek: '',
  startTime: '',
  endTime: '',
  mode: 'qr+ultrasonic' as Class['mode'],
  year: '',
  section: '',
  department: '',
};

export function ClassFormDialog({ 
    isOpen, 
    onOpenChange, 
    classData, 
    faculty,
    courses,
    rooms,
    onSave,
    isLoading,
    isSaving,
}: ClassFormDialogProps) {
  const [formState, setFormState] = useState(INITIAL_STATE);

  const isEditing = !!classData;

  useEffect(() => {
    if (isOpen) {
        if (classData) {
            setFormState({
                courseId: classData.courseId || '',
                facultyId: classData.facultyId || '',
                roomId: classData.roomId || '',
                dayOfWeek: classData.dayOfWeek || '',
                startTime: classData.startTime || '',
                endTime: classData.endTime || '',
                mode: classData.mode || 'qr+ultrasonic',
                year: classData.year || '',
                section: classData.section || '',
                department: classData.department || '',
            });
        } else {
            setFormState(INITIAL_STATE);
        }
    }
  }, [isOpen, classData]);
  
  const handleFieldChange = (field: keyof typeof INITIAL_STATE, value: string) => {
    setFormState(prev => ({...prev, [field]: value}));
  }

  const handleSaveClick = () => {
    const { courseId, facultyId, roomId, dayOfWeek, startTime, endTime, mode, department, year, section } = formState;

    if (!courseId || !facultyId || !roomId || !dayOfWeek || !startTime || !endTime || !mode || !department || !year || !section) {
        toast.error("Please fill out all required fields.");
        return;
    }
    if (endTime <= startTime) {
        toast.error("End time must be after start time.");
        return;
    }

    const selectedFaculty = faculty?.find(f => f.id === facultyId);
    const selectedCourse = courses?.find(c => c.id === courseId);
    const selectedRoom = rooms?.find(r => r.id === roomId);

    if (!selectedFaculty || !selectedCourse || !selectedRoom) {
        toast.error("Invalid selection for course, faculty, or room.");
        return;
    }

    onSave({
        subject: selectedCourse.title,
        courseId: selectedCourse.id,
        courseCode: selectedCourse.code,
        facultyId: selectedFaculty.id,
        facultyName: selectedFaculty.name,
        roomId: selectedRoom.id,
        roomCode: selectedRoom.code,
        dayOfWeek,
        startTime,
        endTime,
        mode,
        year,
        section,
        department,
    });
  };
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  const isDisabled = isLoading || isSaving;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isDisabled && onOpenChange(open)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Class' : 'Add New Class'}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the class details below." : "Enter details for the new class."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
            <div className="space-y-2">
                <Label htmlFor="course">Course *</Label>
                <Select onValueChange={(v) => handleFieldChange('courseId', v)} value={formState.courseId} disabled={isDisabled}>
                    <SelectTrigger id="course"><SelectValue placeholder="Select Course" /></SelectTrigger>
                    <SelectContent>
                        {isLoading || courses.length === 0 ? <SelectItem disabled value="loading">Loading courses...</SelectItem> : courses?.map(c => <SelectItem key={c.id} value={c.id}>{c.title} ({c.code})</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="faculty">Faculty *</Label>
                <Select onValueChange={(v) => handleFieldChange('facultyId', v)} value={formState.facultyId} disabled={isDisabled}>
                    <SelectTrigger id="faculty"><SelectValue placeholder="Select Faculty" /></SelectTrigger>
                    <SelectContent>
                        {isLoading || faculty.length === 0 ? <SelectItem disabled value="loading">Loading faculty...</SelectItem> : faculty?.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="room">Room *</Label>
                <Select onValueChange={(v) => handleFieldChange('roomId', v)} value={formState.roomId} disabled={isDisabled}>
                    <SelectTrigger id="room"><SelectValue placeholder="Select Room" /></SelectTrigger>
                    <SelectContent>
                         {isLoading || rooms.length === 0 ? <SelectItem disabled value="loading">Loading rooms...</SelectItem> : rooms?.map(r => <SelectItem key={r.id} value={r.id}>{r.name} ({r.code})</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="department">Department *</Label>
                  <Input id="department" value={formState.department} onChange={e => handleFieldChange('department', e.target.value)} placeholder="e.g., Computer Science" disabled={isDisabled}/>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="year">Year *</Label>
                  <Input id="year" value={formState.year} onChange={e => handleFieldChange('year', e.target.value)} placeholder="e.g., 3rd" disabled={isDisabled}/>
              </div>
            </div>
             <div className="grid grid-cols-1 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="section">Section *</Label>
                  <Input id="section" value={formState.section} onChange={e => handleFieldChange('section', e.target.value)} placeholder="e.g., A, B, C" disabled={isDisabled}/>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="day">Day of Week *</Label>
                  <Select onValueChange={(v) => handleFieldChange('dayOfWeek', v)} value={formState.dayOfWeek} disabled={isDisabled}>
                      <SelectTrigger id="day"><SelectValue placeholder="Select Day" /></SelectTrigger>
                      <SelectContent>
                          {daysOfWeek.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="mode">Attendance Mode *</Label>
                   <Select onValueChange={(v) => handleFieldChange('mode', v)} value={formState.mode} disabled={isDisabled}>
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
                    <Input id="start-time" type="time" value={formState.startTime} onChange={e => handleFieldChange('startTime', e.target.value)} disabled={isDisabled}/>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="end-time">End Time *</Label>
                    <Input id="end-time" type="time" value={formState.endTime} onChange={e => handleFieldChange('endTime', e.target.value)} disabled={isDisabled}/>
                </div>
            </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel} disabled={isDisabled}>Cancel</Button>
          <Button onClick={handleSaveClick} disabled={isDisabled}>
            {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
