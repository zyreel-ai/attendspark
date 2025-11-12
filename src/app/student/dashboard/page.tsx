'use client';

import DashboardLayout from '@/components/DashboardLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  MessageSquare,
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
import { DashboardBottomNav } from '@/components/DashboardBottomNav';
import { studentNavItems } from '@/config/nav';
import { useIsMobile } from '@/hooks/use-mobile';


// Schedule data would be fetched from a 'courses' or 'enrollments' collection.
type ScheduleEntry = {
    day: string;
    time: string;
    subjectName: string;
    location: string;
};

export default function StudentDashboard() {
  const { user, isUserLoading } = useUser();
  const isMobile = useIsMobile();
  const [currentClassIndex, setCurrentClassIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  // In a real application, schedule and other data would be fetched from Firestore.
  const schedule: ScheduleEntry[] = (user as any)?.schedule || [];
  const academics = (user as any)?.academics || { overallAttendancePercentage: 0 };
  const financial = (user as any)?.financial || { dueAmount: 0 };

  const [todaysClasses, setTodaysClasses] = useState<ScheduleEntry[]>([]);

  useEffect(() => {
    // This effect runs only on the client, preventing hydration mismatch
    const updateCurrentTimeAndClasses = () => {
      const now = new Date();
      setCurrentTime(now);

      const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
      const filteredClasses = schedule.filter(
        (s) => s.day === currentDay
      );
      setTodaysClasses(filteredClasses);
    };

    updateCurrentTimeAndClasses(); // Initial call
    const timer = setInterval(updateCurrentTimeAndClasses, 60000); // Update every minute

    return () => clearInterval(timer);
  }, [schedule]);

  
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
    { name: 'Present', value: academics.overallAttendancePercentage },
    { name: 'Absent', value: 100 - academics.overallAttendancePercentage },
  ];
  const COLORS = ['#00C49F', '#FF8042'];

  return (
    <DashboardLayout title="Student Dashboard" allowedRoles={['student']}>
      <div className="flex-1 pb-16 md:pb-0">
        <div className="space-y-6">
          {/* Welcome Card */}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>
                Welcome, {user.name}!
              </CardTitle>
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>{currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <span className="font-mono">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </CardHeader>
          </Card>

          {/* Today's Classes */}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Today's Classes</CardTitle>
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
                <p className="text-center text-muted-foreground py-4">No classes scheduled for today.</p>
              )}
            </CardContent>
          </Card>
          
          <div className="grid gap-6 md:grid-cols-2">
              {/* Attendance Overview */}
              <Link href="/student/view-attendance">
                  <Card className="shadow-md hover:shadow-lg transition-shadow">
                  <CardHeader>
                      <CardTitle>Attendance Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="h-48 relative">
                    {academics.overallAttendancePercentage > 0 ? (
                      <>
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
                            <span className="text-2xl font-bold">{academics.overallAttendancePercentage}%</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        No attendance data.
                      </div>
                    )}
                  </CardContent>
                  </Card>
              </Link>

              {/* My Assignments */}
              <Link href="/student/assignments">
                  <Card className="flex h-full flex-col justify-center shadow-md hover:shadow-lg transition-shadow">
                      <CardHeader>
                      <CardTitle>My Assignments</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <Button className="w-full">View Assignments</Button>
                      </CardContent>
                  </Card>
              </Link>

              {/* Fee Status */}
              <Link href="/student/fee-status">
                  <Card className="flex h-full flex-col justify-center shadow-md hover:shadow-lg transition-shadow">
                      <CardHeader>
                      <CardTitle>My Fee Status</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <Button className="w-full" variant={financial.dueAmount > 0 ? "destructive" : "default"}>
                              {financial.dueAmount > 0 ? 'Pay Now' : 'View History'}
                          </Button>
                      </CardContent>
                  </Card>
              </Link>
          </div>


          {/* Quick Access */}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Quick Access</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <QuickAccessButton href="/student/documents" icon={FileText} label="SparkLocker" />
              <QuickAccessButton href="/student/academics" icon={BookOpen} label="My Academics" />
              <QuickAccessButton href="/student/chats" icon={MessageSquare} label="Chats" />
              <QuickAccessButton href="/student/approvals" icon={Wallet} label="My Approvals" />
            </CardContent>
          </Card>
        </div>
      </div>
      {isMobile && <DashboardBottomNav items={studentNavItems} />}
    </DashboardLayout>
  );
}

function QuickAccessButton({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string; }) {
    return (
        <Link href={href} className="text-center">
            <Card className="p-4 flex flex-col items-center justify-center aspect-square shadow-md hover:bg-accent hover:shadow-lg transition-all">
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
