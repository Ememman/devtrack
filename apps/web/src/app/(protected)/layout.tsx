'use client';

import type { ReactNode } from 'react';
import { AppHeader } from '@/components/shared/app-header';
import { AppSidebar } from '@/components/shared/sidebar/app-sidebar';
import { AuthGuard } from '@/guards/auth-guard';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-background text-foreground">
        <AppSidebar />
        <div className="flex flex-1 flex-col overflow-x-hidden">
          <AppHeader />
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
