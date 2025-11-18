
'use client';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ShieldAlert, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';

const SettingRow = ({ label, description, children }: { label: string, description: string, children: React.ReactNode }) => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 p-3 rounded-lg border hover:bg-muted/50">
        <div className="space-y-1 pr-4">
            <Label className="font-medium">{label}</Label>
            <p className="text-xs text-muted-foreground leading-snug">{description}</p>
        </div>
        <div className="shrink-0 w-full sm:w-auto">{children}</div>
    </div>
);

export default function AntiProxyPage() {
    const router = useRouter();

    // QR Engine State
    const [qrRefresh, setQrRefresh] = useState([15]);
    const [sessionExpiry, setSessionExpiry] = useState("10");

    // Ultrasonic Engine State
    const [freqHopping, setFreqHopping] = useState(true);
    const [encryptionLevel, setEncryptionLevel] = useState("aes-128");

    // Device Binding State
    const [strictDeviceBinding, setStrictDeviceBinding] = useState(true);
    const [autoBanRoot, setAutoBanRoot] = useState(true);

    // Thresholds State
    const [qrOnlyFail, setQrOnlyFail] = useState(true);
    const [ultrasonicDelay, setUltrasonicDelay] = useState(500);

    const handleSaveSettings = () => {
        toast.success("Anti-proxy settings have been updated.", {
            description: "Changes will apply to all new attendance sessions."
        });
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                </div>
                
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <ShieldAlert className="h-6 w-6" />
                            <CardTitle className="text-xl">Anti-Proxy Security Engine</CardTitle>
                        </div>
                        <CardDescription>
                            Fine-tune the detection parameters for all attendance modes. 
                            Changes will apply globally to new sessions.
                        </CardDescription>
                    </CardHeader>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Column 1 */}
                    <div className="space-y-8">
                        {/* QR Engine */}
                        <Card>
                            <CardHeader>
                                <CardTitle>QR Engine</CardTitle>
                                <CardDescription>Controls for QR code generation and validation.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Refresh Interval" description="How often the QR code regenerates. Shorter is more secure.">
                                    <div className="flex items-center gap-2">
                                        <Slider value={qrRefresh} onValueChange={setQrRefresh} max={30} min={5} step={1} className="w-full sm:w-48" />
                                        <span className="text-sm font-medium w-12 text-center">{qrRefresh[0]}s</span>
                                    </div>
                                </SettingRow>
                                 <SettingRow label="Session Expiry Fallback" description="Default session duration if not set by faculty.">
                                     <Select value={sessionExpiry} onValueChange={setSessionExpiry}>
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select expiry" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="5">5 Minutes</SelectItem>
                                            <SelectItem value="10">10 Minutes</SelectItem>
                                            <SelectItem value="15">15 Minutes</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </SettingRow>
                            </CardContent>
                        </Card>

                        {/* Device Binding */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Device Binding</CardTitle>
                                <CardDescription>Rules for linking students to specific hardware.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Strict Device Binding" description="Prevent students from marking attendance on new, unbound devices.">
                                    <Switch checked={strictDeviceBinding} onCheckedChange={setStrictDeviceBinding} />
                                </SettingRow>
                                <SettingRow label="Device-Change Requires Approval" description="If a student changes device, require admin approval.">
                                    <Switch />
                                </SettingRow>
                                <SettingRow label="Root/Jailbreak Auto-Ban" description="Automatically block attendance from compromised devices.">
                                    <Switch checked={autoBanRoot} onCheckedChange={setAutoBanRoot} />
                                </SettingRow>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Column 2 */}
                    <div className="space-y-8">
                        {/* Ultrasonic Engine */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Ultrasonic Engine</CardTitle>
                                <CardDescription>Configuration for proximity verification via audio.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Frequency Hopping" description="Periodically change the ultrasonic frequency to prevent recordings.">
                                    <Switch checked={freqHopping} onCheckedChange={setFreqHopping} />
                                </SettingRow>
                                <SettingRow label="Encryption Level" description="Security level for the ultrasonic token payload.">
                                    <Select value={encryptionLevel} onValueChange={setEncryptionLevel}>
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select level" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            <SelectItem value="aes-128">AES-128</SelectItem>
                                            <SelectItem value="aes-256">AES-256 (High CPU)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </SettingRow>
                            </CardContent>
                        </Card>
                        
                        {/* Proxy Detection Thresholds */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Proxy Detection Thresholds</CardTitle>
                                <CardDescription>Define automatic failure conditions for suspicious activity.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="QR-Only Scan → Auto Fail" description="If Hybrid mode is active, fail any attempt that lacks an ultrasonic token.">
                                    <Switch checked={qrOnlyFail} onCheckedChange={setQrOnlyFail} />
                                </SettingRow>
                                <SettingRow label="Ultrasonic Delay Limit (ms)" description="Maximum allowed delay between QR scan and ultrasonic detection.">
                                      <div className="flex items-center gap-2">
                                        <Slider value={[ultrasonicDelay]} onValueChange={(v) => setUltrasonicDelay(v[0])} max={2000} min={200} step={50} className="w-full sm:w-48" />
                                        <span className="text-sm font-medium w-16 text-center">{ultrasonicDelay} ms</span>
                                    </div>
                                </SettingRow>
                                <SettingRow label="Replay Detection" description="Analyze audio signals to detect pre-recorded tokens.">
                                    <Select defaultValue="standard">
                                        <SelectTrigger className="w-full sm:w-48">
                                            <SelectValue placeholder="Select sensitivity" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="off">Off</SelectItem>
                                            <SelectItem value="standard">Standard</SelectItem>
                                            <SelectItem value="aggressive">Aggressive</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </SettingRow>
                            </CardContent>
                        </Card>
                    </div>
                </div>
                 <div className="mt-8 flex justify-end">
                     <Button onClick={handleSaveSettings} size="lg">Save All Settings</Button>
                 </div>
            </main>
        </div>
    );
}
