import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found | Cosplay Horizons',
};

export default function NotFound() {
  return (
    <section className="prose">
      <h2 style={{ marginTop: 0 }}>Page not found</h2>
      <p>
        That address does not lead anywhere on Cosplay Horizons. The look
        may have been removed, or the address may have a typo.
      </p>
      <p>Here is where you probably want to be:</p>
      <ul>
        <li>
          <Link href="/">Browse the gallery</Link>
        </li>
        <li>
          <Link href="/cosplayers">Find a cosplayer</Link>
        </li>
        <li>
          <Link href="/armory">Browse the Armory</Link>
        </li>
        <li>
          <Link href="/submit">Submit a cosplay</Link>
        </li>
      </ul>
      <p>
        If you followed a link from this site and landed here, please let us
        know through the <Link href="/contact">contact page</Link> so we can
        fix it.
      </p>
    </section>
  );
}
