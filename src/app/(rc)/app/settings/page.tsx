import { requireJeweler } from '@/lib/ringbuilder/account';
import { SettingsForm } from '@/components/ringbuilder/dashboard/SettingsForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const jeweler = await requireJeweler();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
      <div className="mb-8">
        <p className="rb-caps mb-2 text-rb-gold">Settings</p>
        <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">Your business</h1>
      </div>

      <SettingsForm
        initial={{
          businessName: jeweler.business_name,
          slug: jeweler.slug,
          contactEmail: jeweler.contact_email,
          countryCode: jeweler.country_code ?? '+91',
          whatsapp: (jeweler.whatsapp ?? '').replace(jeweler.country_code ?? '', ''),
          notifyMode: jeweler.notify_mode,
        }}
      />
    </main>
  );
}
