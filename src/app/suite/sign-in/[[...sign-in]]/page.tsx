import { SignIn } from '@clerk/nextjs';

const clerkAppearance = {
  variables: {
    colorPrimary: '#6c5ce7',
    colorText: 'rgba(0, 0, 0, 0.92)',
    borderRadius: '16px',
  },
  elements: {
    card: 'shadow-none border border-black/[0.08]',
  },
};

export default function SuiteSignInPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4" style={{ background: 'var(--suite-bg)' }}>
      <SignIn appearance={clerkAppearance} signUpUrl="/suite/sign-up" fallbackRedirectUrl="/suite" />
    </div>
  );
}
