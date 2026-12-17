import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Shared Developer Wrapped — DevTrack',
  description: 'Read-only shared DevTrack Developer Wrapped snapshot.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function PublicWrappedShareLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
