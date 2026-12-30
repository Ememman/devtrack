import type { Metadata } from 'next';
import { TermsContent } from './terms-content';

export const metadata: Metadata = {
  title: 'Terms of Service — DevTrack',
  description:
    'Terms governing your use of the DevTrack web dashboard, Electron companion, and browser extension.',
};

export default function TermsOfServicePage() {
  return <TermsContent />;
}
