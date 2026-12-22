import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/landing-page';

export const metadata: Metadata = {
  title: 'DevTrack — Developer Journey & Productivity Analytics',
  description:
    'Personal GitHub velocity, offline-first Windows desktop companion, floating Focus Timer, Privacy Center, and Monthly/Yearly Wrapped.',
};

export default function HomePage() {
  return <LandingPage />;
}
