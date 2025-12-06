'use client';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, User, School, Briefcase, Landmark } from "lucide-react";

interface ChatRoom {
    id: string;
    name: string;
    type: string;
}

const getInitials = (name: string) => {
    if (!name) return '??';
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

const getAvatarForRoom = (room: ChatRoom) => {
    switch (room.type) {
        case 'direct':
            return <User className="h-5 w-5" />;
        case 'department':
            return <School className="h-5 w-5" />;
        case 'role_broadcast':
            return <Briefcase className="h-5 w-5" />;
        case 'system':
             return <Landmark className="h-5 w-5" />;
        case 'group':
        default:
            return <Users className="h-5 w-5" />;
    }
};

export const ChatAvatar = ({ room }: { room: ChatRoom }) => {
    if (room.type === 'direct') {
        // For direct messages, we'd typically show the other user's avatar
        return (
            <Avatar>
                <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${room.name}`} alt={room.name} />
                <AvatarFallback>{getInitials(room.name)}</AvatarFallback>
            </Avatar>
        );
    }

    return (
        <Avatar>
            <AvatarFallback className="bg-muted-foreground/20">
                {getAvatarForRoom(room)}
            </AvatarFallback>
        </Avatar>
    );
}
