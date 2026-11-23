import { SpotForm } from "@/components/admin/SpotForm";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email = "" } = await searchParams;
  return (
    <div className="narrow">
      <h1 className="page__title">Walk-in registration</h1>
      <p className="page__lede">For alumni who didn&apos;t fill the form. They can sign in to the app with this email afterwards.</p>
      <SpotForm initialEmail={email} />
    </div>
  );
}
