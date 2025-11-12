// This file is no longer needed as the student dashboard is now the root.
// You can safely delete this file.
// Redirecting to the dashboard page.
import { redirect } from 'next/navigation';

export default function StudentRootPage() {
    redirect('/student/dashboard');
}
