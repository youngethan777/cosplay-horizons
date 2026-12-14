import { ForgotPasswordForm } from '@/components/AuthForms';

export const metadata = { title: 'Forgot password: Cosplay Horizons' };

export default function ForgotPasswordPage() {
  return (
    <>
      <h2>Forgot password</h2>
      <p style={{ maxWidth: '68ch' }}>
        Enter the email address for your account and we will send you a
        link to set a new password.
      </p>
      <ForgotPasswordForm />
    </>
  );
}
