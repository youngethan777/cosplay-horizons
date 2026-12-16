'use client';
import Link from 'next/link';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="prose">
      <h2 style={{ marginTop: 0 }}>Something went wrong</h2>
      <p>
        This page hit a problem on our end. It is not something you did.
        Give it another try, and if it keeps happening, the gallery home
        page is a good place to start over.
      </p>
      <div className="confirmation-actions">
        <button type="button" className="btn" onClick={() => reset()}>
          Try again
        </button>
        <Link className="btn secondary" href="/">
          Back to the gallery
        </Link>
      </div>
    </section>
  );
}
