'use client';

import { useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/shared/app-header';
import { AppSidebar } from '@/components/shared/sidebar/app-sidebar';
import { AuthGuard } from '@/guards/auth-guard';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-background text-foreground">
        <AppSidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex flex-1 flex-col overflow-x-hidden">
          <AppHeader onOpenMobileMenu={() => setMobileOpen(true)} />
          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
