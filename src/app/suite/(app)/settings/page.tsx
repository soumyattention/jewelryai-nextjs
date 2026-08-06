import { UserProfile } from '@clerk/nextjs';

const clerkAppearance = {
  variables: {
    colorPrimary: '#6c5ce7',
    borderRadius: '16px',
  },
  elements: {
    rootBox: 'w-full',
    card: 'shadow-none border border-black/[0.08] w-full',
  },
};

export default function SuiteSettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-[22px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        Settings
      </h1>
      <UserProfile appearance={clerkAppearance} routing="hash" />
    </div>
  );
}
