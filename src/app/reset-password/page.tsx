import { ResetPasswordForm } from '@/components/AuthForms';

export const metadata = { title: 'Set a new password: Cosplay Horizons' };

export default function ResetPasswordPage() {
  return (
    <>
      <h2>Set a new password</h2>
      <ResetPasswordForm />
    </>
  );
}
