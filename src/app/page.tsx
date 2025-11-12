export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight lg:text-5xl">
        AttendSpark
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Effortless Attendance Tracking.
      </p>
      <button className="mt-6 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
        Let's go
      </button>
    </main>
  );
}
