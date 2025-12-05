'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Paperclip, Send, Clock, BarChart, History } from 'lucide-react';
import { toast } from 'sonner';

const sentHistory = [
    { id: 1, title: "Campus Holiday Declared", date: "2024-08-01 10:00 AM", reach: "98%", read: "95%" },
    { id: 2, title: "Urgent: Water Supply Disruption", date: "2024-07-30 02:15 PM", reach: "99%", read: "97%" },
    { id: 3, title: "Invitation to Annual Day", date: "2024-07-25 09:00 AM", reach: "92%", read: "85%" },
];

export default function MDBroadcastPage() {
    const [message, setMessage] = useState('');
    const [priority, setPriority] = useState('normal');

    const handleSend = () => {
        if (!message) {
            toast.error("Message cannot be empty.");
            return;
        }
        toast.info("Simulating broadcast...", {
            description: "In a real app, this would trigger a cloud function to send notifications."
        });
        setTimeout(() => {
            toast.success("Broadcast sent successfully to selected targets.");
            setMessage('');
        }, 1500);
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Broadcast Center</h1>
                <p className="text-muted-foreground">One-tap institution-wide emergency & important announcements.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Broadcast Composer</CardTitle>
                        <CardDescription>Type your message here...</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <Textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Announce a campus-wide holiday, critical alert, or general information..."
                            className="min-h-[150px] text-base"
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="space-y-4">
                                <Label className="font-semibold">Target Audience</Label>
                                <div className="flex items-center space-x-2"><Switch id="target-students" defaultChecked /><Label htmlFor="target-students">All Students</Label></div>
                                <div className="flex items-center space-x-2"><Switch id="target-faculty" defaultChecked /><Label htmlFor="target-faculty">All Faculty</Label></div>
                                <div className="flex items-center space-x-2"><Switch id="target-parents" /><Label htmlFor="target-parents">All Parents</Label></div>
                            </div>
                            <div className="space-y-4">
                                <Label className="font-semibold">Delivery Mode</Label>
                                <div className="flex items-center space-x-2"><Switch id="mode-push" defaultChecked disabled /><Label htmlFor="mode-push">Push Notification (Instant)</Label></div>
                                <div className="flex items-center space-x-2"><Switch id="mode-banner" /><Label htmlFor="mode-banner">In-app Banner (Persistent)</Label></div>
                                <div className="flex items-center space-x-2"><Switch id="mode-sms" /><Label htmlFor="mode-sms">SMS to Parents</Label></div>
                                <div className="flex items-center space-x-2"><Switch id="mode-email" /><Label htmlFor="mode-email">Email</Label></div>
                            </div>
                        </div>
                        
                         <div className="space-y-4">
                             <Label className="font-semibold">Priority Level</Label>
                             <RadioGroup defaultValue="normal" value={priority} onValueChange={setPriority} className="flex flex-col sm:flex-row gap-4">
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="normal" id="p-normal" /><Label htmlFor="p-normal">Normal</Label></div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="urgent" id="p-urgent" /><Label htmlFor="p-urgent" className="text-amber-600">Urgent (Red Banner)</Label></div>
                                 <div className="flex items-center space-x-2"><RadioGroupItem value="critical" id="p-critical" /><Label htmlFor="p-critical" className="text-red-600 font-bold">Critical (Full-Screen Alert)</Label></div>
                             </RadioGroup>
                         </div>
                         
                         <div className="flex flex-col sm:flex-row gap-4 justify-between items-center pt-4">
                            <Button variant="outline"><Paperclip className="mr-2 h-4 w-4"/> Attach File</Button>
                            <div className="flex gap-2">
                                <Button variant="secondary"><Clock className="mr-2 h-4 w-4"/> Schedule</Button>
                                <Button size="lg" className="bg-red-600 hover:bg-red-700" onClick={handleSend}><Send className="mr-2 h-4 w-4"/> Send to Entire Campus</Button>
                            </div>
                         </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><History className="h-5 w-5"/> Sent History</CardTitle>
                        <CardDescription>Last 50 broadcasts sent.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {sentHistory.map(item => (
                            <div key={item.id} className="p-3 border rounded-lg hover:bg-muted/50">
                                <p className="font-medium truncate">{item.title}</p>
                                <p className="text-xs text-muted-foreground">{item.date}</p>
                                <div className="flex justify-between items-center text-xs mt-2">
                                    <span>Reach: <span className="font-semibold">{item.reach}</span></span>
                                    <span>Read: <span className="font-semibold">{item.read}</span></span>
                                    <Button variant="ghost" size="sm" className="h-6 px-2">Re-send</Button>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}