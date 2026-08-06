import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { SuiteNav } from '../../../components/suite/SuiteNav';
import { SuiteTopbar } from '../../../components/suite/SuiteTopbar';
import { getOrCreateSuiteUser } from '../../../services/suite-db';

export default async function SuiteAppLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();

  if (!userId) {
    redirect('/suite/sign-in');
  }

  const user = await currentUser();
  const suiteUser = await getOrCreateSuiteUser(userId, user?.primaryEmailAddress?.emailAddress ?? null);

  return (
    <>
      <SuiteNav />
      <div className="md:pl-60">
        <SuiteTopbar creditsBalance={suiteUser.credits_balance} />
        <main className="px-4 pb-24 pt-4 md:px-8 md:pb-10 md:pt-6">{children}</main>
      </div>
    </>
  );
}
