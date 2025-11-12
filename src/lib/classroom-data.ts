export interface Classroom {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    radius: number; // in meters
}

export const allClassrooms: Classroom[] = [
    { id: 'A101', name: 'Room A-101', latitude: 17.4435, longitude: 78.3789, radius: 50 },
    { id: 'A102', name: 'Room A-102', latitude: 17.4436, longitude: 78.3790, radius: 50 },
    { id: 'B205', name: 'Room B-205', latitude: 17.4440, longitude: 78.3785, radius: 50 },
    { id: 'C301', name: 'Room C-301', latitude: 17.4430, longitude: 78.3795, radius: 50 },
    { id: 'D-LH-1', name: 'Lecture Hall 1 (D-Block)', latitude: 17.4445, longitude: 78.3798, radius: 75 },
    { id: 'CSE-LAB1', name: 'CSE Lab 1', latitude: 17.4432, longitude: 78.3780, radius: 50 },
];
