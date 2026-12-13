import { SignUpForm } from '@/components/AuthForms';
export const metadata = { title: 'Create an Account: Cosplay Horizons' };
export default function SignUpPage() {
  return (
    <>
      <h2>Create an Account</h2>
      <p style={{ maxWidth: '68ch' }}>
        An account is free and always optional. Guests can post without
        one. With an account your posts go live right away, you get your
        own profile page, and you can edit, hide, or delete your looks
        yourself. You can also earn badges, keep a group photo album,
        write articles, and post props in the Armory.
      </p>
      <SignUpForm />
    </>
  );
}
