import type { Metadata } from 'next';

import { BookForm } from '@/components/forms';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Start a project',
  description:
    'Tell Pyramid about your project. We reply within two working days with a first take on scope, timeline and cost.',
  path: '/book',
});

const Index = () => {
  return (
    <section className="min-h-screen w-full bg-bg-1 px-4 pb-[var(--fab-clearance)] pt-28 sm:pb-24 sm:pt-32">
      <BookForm />
    </section>
  );
};
export default Index;
