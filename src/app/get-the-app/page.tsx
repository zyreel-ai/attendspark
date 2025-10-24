'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { DownloadCloud } from "lucide-react";

// Placeholder for platform-specific icons
const GooglePlayIcon = () => (
    <svg className="mr-2 h-6 w-6" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Google Play</title><path d="M2.368 2.368a2.553 2.553 0 0 0 0 3.593L8.01 8.01v7.98L2.368 21.632a2.553 2.553 0 0 0 0-3.593L5.59 15.22V8.78L2.368 5.59a2.553 2.553
 0 0 0 0-3.222zm16.929-.02 3.222 3.222-10.89 10.89-3.222-3.222 10.89-10.89zm-1.802 18.252a2.553 2.553 0 0 0 3.593 0l3.222-3.222-7.98-7.98-3.593 3.593 4.758 4.757zM2.368 21.632l10.89-10.89-3.222-3.222L2.368 15.22v6.412z"/></svg>
);

const AppStoreIcon = () => (
    <svg className="mr-2 h-6 w-6" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>App Store</title><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm-1.284 18.528c-.848.84-2.112 1.344-3.132 1.344-1.224 0-2.28-.6-3.096-1.524-.84-.924-1.344-2.124-1.344-3.324 0-2.316 1.344-3.924 3.564-4.524.816-.216 1.632-.312 2.436-.312.804 0 1.5.12 2.088.348l.216.084.144.06c.6.264 1.128.66 1.524 1.188l-1.428 1.416c-.48-.48-.996-.804-1.548-.972-.552-.168-1.128-.252-1.728-.252-1.188 0-2.136.528-2.844 1.584-.708 1.056-1.068 2.364-1.068 3.924 0 1.56.36 2.856 1.08 3.888.72.996 1.68 1.488 2.88 1.488 1.164 0 2.088-.432 2.772-1.296l.168-.192.108-.132.084-.108c.504-.636.756-1.344.756-2.124h-3.324v-2.1h5.688c.036.3.06.6.06.912 0 1.5-.48 2.856-1.428 4.056z"/></svg>
);


export default function GetTheAppPage() {
  return (
    <DashboardLayout>
      <div className="flex flex-col items-center justify-center text-center">
        <div className="mb-8">
            <DownloadCloud className="h-16 w-16 text-primary" />
        </div>
        <h1 className="text-4xl font-bold font-headline tracking-tight">
          Get the Mobile App
        </h1>
        <p className="text-muted-foreground mt-2 max-w-lg">
          Enjoy the full experience of students notes on your mobile device. Access your notes anytime, anywhere.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Button size="lg" disabled>
                <AppStoreIcon />
                Download on the App Store
            </Button>
            <Button size="lg" disabled>
                <GooglePlayIcon />
                Get it on Google Play
            </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-4">(Coming Soon)</p>

      </div>
    </DashboardLayout>
  );
}
