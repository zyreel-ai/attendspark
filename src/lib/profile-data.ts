// In a real application, this data would come from a backend API call
// For this prototype, it's hardcoded to simulate a complete student profile.

type StudentProfile = {
    personal: {
      name: string;
      rollNumber: string;
      year: number;
      section: string;
      profilePictureUrl: string;
    };
    academics: {
      overallAttendancePercentage: number;
      pendingAssignments: number;
      subjects: { subjectCode: string; subjectName: string; attendance: number }[];
      attendanceLog: {
        id: string;
        date: string;
        subjectName: string;
        status: 'Present' | 'Absent';
      }[];
      attendanceStats: {
        overallPercentage: number;
        classesAttended: number;
        classesMissed: number;
      }
    };
    financial: {
      dueAmount: number;
      nextDueDate: string;
    };
    schedule: {
      day: string;
      time: string;
      subjectName: string;
      subjectCode: string;
      facultyName: string;
      location: string;
    }[];
  };
  
  export const studentKoppulaAnjanData: StudentProfile = {
    personal: {
      name: "Koppula Anjan",
      rollNumber: "21A91A05J4",
      year: 3,
      section: "C",
      profilePictureUrl: "https://picsum.photos/seed/student1/200/200"
    },
    academics: {
      overallAttendancePercentage: 72,
      pendingAssignments: 3,
      subjects: [
        { subjectCode: "CS301", subjectName: "Data Structures", attendance: 80 },
        { subjectCode: "MA302", subjectName: "Mathematics III", attendance: 65 },
        { subjectCode: "EC303", subjectName: "Digital Circuits", attendance: 75 },
        { subjectCode: "CS304", subjectName: "Algorithms", attendance: 90 },
      ],
      attendanceLog: [
        { id: "al1", date: "2024-07-28", subjectName: "Data Structures", status: "Present" },
        { id: "al2", date: "2024-07-28", subjectName: "Mathematics III", status: "Absent" },
        { id: "al3", date: "2024-07-27", subjectName: "Digital Circuits", status: "Present" },
        { id: "al4", date: "2024-07-27", subjectName: "Algorithms", status: "Present" },
        { id: "al5", date: "2024-07-26", subjectName: "Data Structures", status: "Present" },
      ],
      attendanceStats: {
        overallPercentage: 72,
        classesAttended: 124,
        classesMissed: 48,
      }
    },
    financial: {
      dueAmount: 5000,
      nextDueDate: "2024-08-15"
    },
    schedule: [
        // Monday
        { day: "Monday", time: "09:30 - 10:30", subjectName: "Data Structures", subjectCode: "CS301", facultyName: "Dr. S. Verma", location: "B-201" },
        { day: "Monday", time: "10:30 - 11:30", subjectName: "Mathematics III", subjectCode: "MA302", facultyName: "Prof. R. Gupta", location: "A-105" },
        // Tuesday
        { day: "Tuesday", time: "09:30 - 10:30", subjectName: "Digital Circuits", subjectCode: "EC303", facultyName: "Dr. P. Sharma", location: "C-302" },
        { day: "Tuesday", time: "11:30 - 12:30", subjectName: "Algorithms", subjectCode: "CS304", facultyName: "Dr. A. Khan", location: "B-202" },
        // ... add more for other days
        { day: "Wednesday", time: "09:30 - 10:30", subjectName: "Data Structures", subjectCode: "CS301", facultyName: "Dr. S. Verma", location: "B-201" },
    ]
  };
  
  // A utility function to find the current or next class based on the current time
  export const getCurrentOrNextClassForRole = (role: 'student' | 'faculty') => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Current time in minutes from midnight
  
    // For now, we only have student data
    if (role !== 'student') {
        return { currentClass: null, nextClass: null };
    }
  
    const schedule = studentKoppulaAnjanData.schedule;
  
    const todaySchedule = schedule
      .filter(s => s.day === currentDay)
      .map(s => {
        const [startTime, endTime] = s.time.split(' - ');
        const [startHour, startMinute] = startTime.split(':').map(Number);
        const [endHour, endMinute] = endTime.split(':').map(Number);
        return {
          ...s,
          startTimeMinutes: startHour * 60 + startMinute,
          endTimeMinutes: endHour * 60 + endMinute
        };
      })
      .sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);
  
    const currentClass = todaySchedule.find(
      s => currentTime >= s.startTimeMinutes && currentTime < s.endTimeMinutes
    );
  
    const nextClass = todaySchedule.find(s => s.startTimeMinutes > currentTime);
  
    return {
      currentClass: currentClass || null,
      nextClass: nextClass || null
    };
  };
  
