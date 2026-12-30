import type { Metadata } from 'next';
import { PrivacyPolicyContent } from './privacy-policy-content';

export const metadata: Metadata = {
  title: 'Privacy Policy — DevTrack',
  description:
    'How DevTrack collects, protects, retains, and deletes your personal developer analytics data.',
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyContent />;
}
