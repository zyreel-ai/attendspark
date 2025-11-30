
'use client';
import { useMemo, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ShieldAlert, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { useFirestore, useDoc, updateDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

const SettingRow = ({ label, description, children }: { label: string, description: string, children: React.ReactNode }) => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 p-3 rounded-lg border hover:bg-muted/50">
        <div className="space-y-1 pr-4">
            <Label className="font-medium">{label}</Label>
            <p className="text-xs text-muted-foreground leading-snug">{description}</p>
        </div>
        <div className="shrink-0 w-full sm:w-auto">{children}</div>
    </div>
);

interface AntiProxyConfig {
    qrRefreshInterval?: number;
    sessionExpiryFallback?: string;
    freqHopping?: boolean;
    encryptionLevel?: string;
    strictDeviceBinding?: boolean;
    deviceChangeApproval?: boolean;
    autoBanRoot?: boolean;
    qrOnlyFail?: boolean;
    ultrasonicDelayLimit?: number;
    replayDetection?: string;
}

export default function AntiProxyPage() {
    const router = useRouter();
    const firestore = useFirestore();
    
    const configDocRef = useMemoFirebase(() => firestore ? doc(firestore, 'config', 'anti-proxy') : null, [firestore]);
    const { data: savedConfig, isLoading } = useDoc<AntiProxyConfig>(configDocRef);
    
    const [config, setConfig] = useState<Partial<AntiProxyConfig>>({});
    
    useEffect(() => {
        if(savedConfig) {
            setConfig({
                qrRefreshInterval: savedConfig.qrRefreshInterval ?? 15,
                sessionExpiryFallback: savedConfig.sessionExpiryFallback ?? "10",
                freqHopping: savedConfig.freqHopping ?? true,
                encryptionLevel: savedConfig.encryptionLevel ?? "aes-128",
                strictDeviceBinding: savedConfig.strictDeviceBinding ?? true,
                deviceChangeApproval: savedConfig.deviceChangeApproval ?? false,
                autoBanRoot: savedConfig.autoBanRoot ?? true,
                qrOnlyFail: savedConfig.qrOnlyFail ?? true,
                ultrasonicDelayLimit: savedConfig.ultrasonicDelayLimit ?? 500,
                replayDetection: savedConfig.replayDetection ?? 'standard',
            });
        }
    }, [savedConfig]);

    const handleSaveSettings = () => {
        if (!configDocRef) return;
        updateDocumentNonBlocking(configDocRef, config);
        toast.success("Anti-proxy settings have been saved.", {
            description: "Changes will apply to all new attendance sessions."
        });
    }

    if (isLoading) {
        return <div className="p-8 space-y-4 animate-pulse">
            <h1 className="text-2xl font-semibold"><Skeleton className="h-8 w-64" /></h1>
            <Card><CardHeader><Skeleton className="h-8 w-48" /></CardHeader><CardContent><Skeleton className="h-32 w-full" /></CardContent></Card>
             <Card><CardHeader><Skeleton className="h-8 w-48" /></CardHeader><CardContent><Skeleton className="h-32 w-full" /></CardContent></Card>
        </div>
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Anti-Proxy Engine</h1>
                </div>
                
                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <ShieldAlert className="h-6 w-6" />
                            <CardTitle>Engine Settings</CardTitle>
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
                        <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                            <CardHeader>
                                <CardTitle>QR Engine</CardTitle>
                                <CardDescription>Controls for QR code generation and validation.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Refresh Interval" description="How often the QR code regenerates. Shorter is more secure.">
                                    <div className="flex items-center gap-2">
                                        <Slider value={[config.qrRefreshInterval || 15]} onValueChange={(v) => setConfig(c => ({...c, qrRefreshInterval: v[0]}))} max={30} min={5} step={1} className="w-full sm:w-48" />
                                        <span className="text-sm font-medium w-12 text-center">{config.qrRefreshInterval || 15}s</span>
                                    </div>
                                </SettingRow>
                                 <SettingRow label="Session Expiry Fallback" description="Default session duration if not set by faculty.">
                                     <Select value={config.sessionExpiryFallback} onValueChange={(v) => setConfig(c => ({...c, sessionExpiryFallback: v}))}>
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
                        <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                            <CardHeader>
                                <CardTitle>Device Binding</CardTitle>
                                <CardDescription>Rules for linking students to specific hardware.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Strict Device Binding" description="Prevent students from marking attendance on new, unbound devices.">
                                    <Switch checked={config.strictDeviceBinding} onCheckedChange={(v) => setConfig(c => ({...c, strictDeviceBinding: v}))} />
                                </SettingRow>
                                <SettingRow label="Device-Change Requires Approval" description="If a student changes device, an alert is raised for admin approval.">
                                    <Switch checked={config.deviceChangeApproval} onCheckedChange={(v) => setConfig(c => ({...c, deviceChangeApproval: v}))} />
                                </SettingRow>
                                <SettingRow label="Root/Jailbreak Auto-Ban" description="Automatically block attendance from compromised devices.">
                                    <Switch checked={config.autoBanRoot} onCheckedChange={(v) => setConfig(c => ({...c, autoBanRoot: v}))} />
                                </SettingRow>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Column 2 */}
                    <div className="space-y-8">
                        {/* Ultrasonic Engine */}
                        <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                            <CardHeader>
                                <CardTitle>Ultrasonic Engine</CardTitle>
                                <CardDescription>Configuration for proximity verification via audio.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="Frequency Hopping" description="Periodically change the ultrasonic frequency to prevent recordings.">
                                    <Switch checked={config.freqHopping} onCheckedChange={(v) => setConfig(c => ({...c, freqHopping: v}))} />
                                </SettingRow>
                                <SettingRow label="Encryption Level" description="Security level for the ultrasonic token payload.">
                                    <Select value={config.encryptionLevel} onValueChange={(v) => setConfig(c => ({...c, encryptionLevel: v}))}>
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
                        <Card className="animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                            <CardHeader>
                                <CardTitle>Proxy Detection Thresholds</CardTitle>
                                <CardDescription>Define automatic failure conditions for suspicious activity.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <SettingRow label="QR-Only Scan → Auto Fail" description="If Hybrid mode is active, fail any attempt that lacks an ultrasonic token.">
                                    <Switch checked={config.qrOnlyFail} onCheckedChange={(v) => setConfig(c => ({...c, qrOnlyFail: v}))} />
                                </SettingRow>
                                <SettingRow label="Ultrasonic Delay Limit (ms)" description="Maximum allowed delay between QR scan and ultrasonic detection.">
                                      <div className="flex items-center gap-2">
                                        <Slider value={[config.ultrasonicDelayLimit || 500]} onValueChange={(v) => setConfig(c => ({...c, ultrasonicDelayLimit: v[0]}))} max={2000} min={200} step={50} className="w-full sm:w-48" />
                                        <span className="text-sm font-medium w-16 text-center">{config.ultrasonicDelayLimit || 500} ms</span>
                                    </div>
                                </SettingRow>
                                <SettingRow label="Replay Detection" description="Analyze audio signals to detect pre-recorded tokens.">
                                    <Select value={config.replayDetection} onValueChange={(v) => setConfig(c => ({...c, replayDetection: v}))}>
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

