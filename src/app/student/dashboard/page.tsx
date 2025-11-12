'use client';

import DashboardLayout from '@/components/DashboardLayout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { useEffect, useState }from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Skeleton } from '@/components/ui/skeleton';

// NOTE: Schedule data would be fetched from a 'courses' or 'enrollments'
// collection in a real application. We use a MOCK schedule for now.
const MOCK_SCHEDULE = [
    { day: "Monday", time: "09:30 - 10:30", subjectName: "Data Structures", location: "B-201" },
    { day: "Monday", time: "10:30 - 11:30", subjectName: "Mathematics III", location: "A-105" },
    { day: "Tuesday", time: "09:30 - 10:30", subjectName: "Digital Circuits", location: "C-302" },
    { day: "Tuesday", time: "11:30 - 12:30", subjectName: "Algorithms", location: "B-202" },
    { day: "Wednesday", time: "09:30 - 10:30", subjectName: "Data Structures", location: "B-201" },
];
type ScheduleEntry = typeof MOCK_SCHEDULE[0];


const MOCK_DATA = {
    academics: {
      overallAttendancePercentage: 72,
      pendingAssignments: 3,
    },
    financial: {
      dueAmount: 5000,
      nextDueDate: "2024-08-15"
    }
};


// Animated Welcome Text Component
function AnimatedWelcome() {
  const greetings = ["Welcome,", "Hello,", "¡Hola,", "Bonjour,", "Namaste,"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % greetings.length);
    }, 2000); // Change text every 2 seconds
    return () => clearInterval(interval);
  }, [greetings.length]);

  return (
    <div className="relative inline-block h-8 w-28">
      {greetings.map((greeting, i) => (
        <span
          key={i}
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        >
          {greeting}
        </span>
      ))}
    </div>
  );
}


export default function StudentDashboard() {
  const { user, isUserLoading } = useUser();
  const [currentClassIndex, setCurrentClassIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [todaysClasses, setTodaysClasses] = useState<ScheduleEntry[]>([]);

  useEffect(() => {
    // This effect runs only on the client, preventing hydration mismatch
    const updateCurrentTimeAndClasses = () => {
      const now = new Date();
      setCurrentTime(now);

      const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
      const filteredClasses = MOCK_SCHEDULE.filter(
        (s) => s.day === currentDay
      );
      setTodaysClasses(filteredClasses);
    };

    updateCurrentTimeAndClasses(); // Initial call
    const timer = setInterval(updateCurrentTimeAndClasses, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  
  const handleNextClass = () => {
    setCurrentClassIndex((prev) => (prev + 1) % todaysClasses.length);
  };

  const handlePrevClass = () => {
    setCurrentClassIndex((prev) => (prev - 1 + todaysClasses.length) % todaysClasses.length);
  };
  
  useEffect(() => {
    // Reset index if the number of today's classes changes
    setCurrentClassIndex(0);
  }, [todaysClasses.length]);


  const displayedClass = todaysClasses[currentClassIndex] || null;

  if (isUserLoading || !user || !currentTime) {
      return <DashboardLoadingSkeleton />;
  }
  
  const attendanceData = [
    { name: 'Present', value: MOCK_DATA.academics.overallAttendancePercentage },
    { name: 'Absent', value: 100 - MOCK_DATA.academics.overallAttendancePercentage },
  ];
  const COLORS = ['#00C49F', '#FF8042'];

  return (
    <DashboardLayout title="Student Dashboard" allowedRoles={['student']}>
      <div className="space-y-6">
        {/* Welcome Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AnimatedWelcome /> {user.name}!
            </CardTitle>
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <span>{currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              <span className="font-mono">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </CardHeader>
        </Card>

        {/* Today's Classes */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Classes</CardTitle>
            <CardDescription>Your schedule for today</CardDescription>
          </CardHeader>
          <CardContent>
            {displayedClass ? (
              <div className="space-y-4">
                <div className="p-4 border rounded-lg text-center">
                  <p className="font-semibold">{displayedClass.subjectName}</p>
                  <p className="text-sm text-muted-foreground">{displayedClass.time}</p>
                  <p className="text-xs text-muted-foreground">Room: {displayedClass.location}</p>
                </div>
                <div className="flex items-center justify-between">
                  <Button variant="outline" size="icon" onClick={handlePrevClass} disabled={todaysClasses.length <= 1}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Link href="/student/scan-qr" passHref>
                    <Button>Mark Attendance</Button>
                  </Link>
                  <Button variant="outline" size="icon" onClick={handleNextClass} disabled={todaysClasses.length <= 1}>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground">No classes scheduled for today.</p>
            )}
          </CardContent>
        </Card>
        
        <div className="grid gap-6 md:grid-cols-2">
            {/* Attendance Overview */}
            <Link href="/student/view-attendance">
                <Card className="hover:border-primary transition-all">
                <CardHeader>
                    <CardTitle>Attendance Overview</CardTitle>
                </CardHeader>
                <CardContent className="h-48 relative">
                    <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                        data={attendanceData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                        >
                        {attendanceData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-2xl font-bold">{MOCK_DATA.academics.overallAttendancePercentage}%</span>
                    </div>
                </CardContent>
                </Card>
            </Link>

            {/* My Assignments */}
            <Card>
                <CardHeader>
                <CardTitle>My Assignments</CardTitle>
                <CardDescription>
                    {MOCK_DATA.academics.pendingAssignments > 0
                    ? `You have ${MOCK_DATA.academics.pendingAssignments} pending assignments.`
                    : 'No pending assignments. Great job!'}
                </CardDescription>
                </CardHeader>
                <CardContent>
                <Link href="/student/assignments" passHref>
                    <Button className="w-full">View Assignments</Button>
                </Link>
                </CardContent>
            </Card>

            {/* Fee Status */}
            <Card>
                <CardHeader>
                <CardTitle>My Fee Status</CardTitle>
                <CardDescription>
                    {MOCK_DATA.financial.dueAmount > 0
                    ? `Next due on ${MOCK_DATA.financial.nextDueDate}`
                    : 'All fees are cleared.'}
                </CardDescription>
                </CardHeader>
                <CardContent>
                <Link href="/student/fee-status" passHref>
                    <Button className="w-full" variant={MOCK_DATA.financial.dueAmount > 0 ? "destructive" : "default"}>
                        {MOCK_DATA.financial.dueAmount > 0 ? 'Pay Now' : 'View History'}
                    </Button>
                </Link>
                </CardContent>
            </Card>
        </div>


        {/* Quick Access */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <QuickAccessButton href="/student/documents" icon={FileText} label="SparkLocker" />
            <QuickAccessButton href="/student/academics" icon={BookOpen} label="My Academics" />
            <QuickAccessButton href="/student/approvals" icon={Wallet} label="My Approvals" />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

function QuickAccessButton({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string; }) {
    return (
        <Link href={href} className="text-center">
            <Card className="p-4 flex flex-col items-center justify-center aspect-square hover:bg-accent transition-colors">
                <Icon className="h-8 w-8 mb-2" />
                <span className="text-sm font-medium">{label}</span>
            </Card>
        </Link>
    )
}

function DashboardLoadingSkeleton() {
    return (
         <DashboardLayout title="Loading..." allowedRoles={['student']}>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                </Card>
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/3" />
                         <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent className="flex flex-col items-center space-y-4">
                        <Skeleton className="h-20 w-full" />
                        <div className="flex justify-between w-full">
                            <Skeleton className="h-10 w-10" />
                            <Skeleton className="h-10 w-24" />
                            <Skeleton className="h-10 w-10" />
                        </div>
                    </CardContent>
                </Card>
                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-6 w-1/2" />
                        </CardHeader>
                        <CardContent className="h-48 flex items-center justify-center">
                            <Skeleton className="h-32 w-32 rounded-full" />
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader>
                            <Skeleton className="h-6 w-1/2" />
                            <Skeleton className="h-4 w-3/4" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-10 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </div>
         </DashboardLayout>
    )
}
