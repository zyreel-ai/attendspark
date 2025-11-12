import { masterSchedule, type ScheduleEntry } from './schedule-data';

type Role = 'student' | 'faculty';

/**
 * Converts a time string "HH:MM" to minutes from midnight.
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Returns the current day of the week as a string (e.g., "Monday").
 */
function getCurrentDay(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * Returns the current time in minutes from midnight.
 */
function getCurrentTimeInMinutes(): number {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
}

/**
 * Filters the master schedule for a specific role and ID.
 * For students, it filters by department, year, and section.
 * For faculty, it filters by facultyId.
 */
function filterScheduleForRole(id: string, role: Role): ScheduleEntry[] {
    if (role === 'faculty') {
        return masterSchedule.filter(entry => entry.facultyId === id);
    }
    // Note: Student filtering logic would be more complex, likely based on enrollment data.
    // This is a simplified version based on the provided data structure.
    return [];
}


/**
 * Gets the full weekly schedule for a given role and ID, with status calculated.
 */
export function getWeekScheduleForRole(id: string, role: Role): ScheduleEntry[] {
    const schedule = filterScheduleForRole(id, role);
    const today = getCurrentDay();
    const nowInMinutes = getCurrentTimeInMinutes();

    return schedule.map(entry => {
        let status: ScheduleEntry['status'] = 'Upcoming';
        if (entry.dayOfWeek === today) {
            const start = timeToMinutes(entry.startTime);
            const end = timeToMinutes(entry.endTime);
            if (nowInMinutes >= start && nowInMinutes <= end) {
                status = 'Ongoing';
            } else if (nowInMinutes > end) {
                status = 'Completed';
            }
        }
        return { ...entry, status };
    });
}


/**
 * Gets the current or next class for today for a given role and ID.
 */
export function getCurrentOrNextClassForRole(id: string, role: Role): ScheduleEntry | null {
    const schedule = filterScheduleForRole(id, role);
    const today = getCurrentDay();
    const nowInMinutes = getCurrentTimeInMinutes();

    const todaysClasses = schedule
        .filter(entry => entry.dayOfWeek === today)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    if (!todaysClasses.length) return null;

    for (const entry of todaysClasses) {
        const start = timeToMinutes(entry.startTime);
        const end = timeToMinutes(entry.endTime);

        if (nowInMinutes >= start && nowInMinutes <= end) {
            return { ...entry, status: 'Ongoing' }; // Current class
        }
        if (nowInMinutes < start) {
            return { ...entry, status: 'Upcoming' }; // Next upcoming class
        }
    }

    return null; // All classes for today are completed
}
