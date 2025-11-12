export type ScheduleEntry = {
    id: string;
    subjectName: string;
    courseCode: string;
    facultyId: string;
    dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
    startTime: string; // "HH:MM" 24-hour format
    endTime: string;   // "HH:MM" 24-hour format
    department: 'CSE' | 'ECE' | 'EEE' | 'MECH' | 'CIVIL';
    year: '1st' | '2nd' | '3rd' | '4th';
    section: 'A' | 'B' | 'C';
    room: string; // Classroom ID from allClassrooms
    status?: 'Ongoing' | 'Upcoming' | 'Completed';
  };
  
  // This is the master schedule for the entire institution.
  export const masterSchedule: ScheduleEntry[] = [
    // === MONDAY ===
    {
      id: 'MON-CSE-3A-AI',
      subjectName: 'Artificial Intelligence',
      courseCode: 'CS601',
      facultyId: 'FAC001SK',
      dayOfWeek: 'Monday',
      startTime: '10:30',
      endTime: '11:20',
      department: 'CSE',
      year: '3rd',
      section: 'A',
      room: 'A101',
    },
    {
      id: 'MON-ECE-2B-DS',
      subjectName: 'Digital Systems',
      courseCode: 'EC402',
      facultyId: 'FAC002AP',
      dayOfWeek: 'Monday',
      startTime: '11:30',
      endTime: '12:20',
      department: 'ECE',
      year: '2nd',
      section: 'B',
      room: 'B205',
    },
    {
      id: 'MON-CSE-3A-CN',
      subjectName: 'Computer Networks',
      courseCode: 'CS602',
      facultyId: 'FAC001SK',
      dayOfWeek: 'Monday',
      startTime: '14:00',
      endTime: '14:50',
      department: 'CSE',
      year: '3rd',
      section: 'A',
      room: 'A102',
    },
  
    // === TUESDAY ===
    {
      id: 'TUE-CSE-4A-ML',
      subjectName: 'Machine Learning',
      courseCode: 'CS701',
      facultyId: 'FAC001SK',
      dayOfWeek: 'Tuesday',
      startTime: '09:30',
      endTime: '10:20',
      department: 'CSE',
      year: '4th',
      section: 'A',
      room: 'C301',
    },
    {
        id: 'TUE-EEE-1A-BE',
        subjectName: 'Basic Electronics',
        courseCode: 'EE201',
        facultyId: 'FAC003NN',
        dayOfWeek: 'Tuesday',
        startTime: '10:30',
        endTime: '11:20',
        department: 'EEE',
        year: '1st',
        section: 'A',
        room: 'D-LH-1',
    },
  
    // === WEDNESDAY ===
    {
      id: 'WED-CSE-3A-AI',
      subjectName: 'Artificial Intelligence',
      courseCode: 'CS601',
      facultyId: 'FAC001SK',
      dayOfWeek: 'Wednesday',
      startTime: '11:30',
      endTime: '12:20',
      department: 'CSE',
      year: '3rd',
      section: 'A',
      room: 'A101',
    },
  
    // ... add more schedule entries for other days and departments
  ];
  