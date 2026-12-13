import Link from 'next/link';

export const metadata = { title: 'FAQ & Rules: Cosplay Horizons' };

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: 'What is Cosplay Horizons?',
    a: 'A searchable gallery where cosplayers share their looks and get credited. Search by character, series, event, or cosplayer.',
  },
  {
    q: 'Do I need an account to post?',
    a: 'No. Anyone can post as a guest. Guest posts are reviewed before they appear. An account lets your posts go live right away and lets you manage them yourself.',
  },
  {
    q: 'What does an account get me?',
    a: 'Your own profile page, the ability to edit, hide, or delete your looks, Photo Flares, earned badges, group photo albums, articles, and posting in the Armory.',
  },
  {
    q: 'How do I claim looks I posted as a guest?',
    a: 'Create an account, then open the Claim Looks tab in your account. Pick your platform and type your handle, and the site gives you a short claim code. Save that code somewhere safe, because it is your proof the claim is yours if it is ever disputed. Then claim, and your guest looks are linked to your account right away. We never ask for your social media password.',
  },
  {
    q: 'What photos can I post?',
    a: 'Up to 5 per look. The cover must be your favorite solo shot of the credited cosplayer. The rest may be group shots.',
  },
  {
    q: 'Can I post an original character?',
    a: 'Yes. Tick the Original Character box and the form asks for your OC name and genre or source instead of a character name and series.',
  },
  {
    q: 'What is the Armory?',
    a: 'A section for props: weapons, armor, masks, and accessories. Anyone can browse and search it. Account holders can post, and the cover photo must show only the prop.',
  },
  {
    q: 'How do I get a photo removed?',
    a: (
      <>
        If you posted as a guest and a photo is yours, use the{' '}
        <Link href="/remove">Removal page</Link> and it will be hidden
        right away while the request is checked. If you have an account,
        you can remove your own photos at any time from your account. We
        aim to act on removal requests as soon as we can, usually within
        48 hours.
      </>
    ),
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes. You choose whether your looks stay up as guest posts or are deleted with the account. Deleted accounts and looks can be recovered for 30 days.',
  },
];

const RULES: string[] = [
  'Only post cosplays of yourself, or group shots where you are prominently featured. If someone else is the central focus of a photo, they should be the one to post it. Credit is always given.',
  'Credit photographers when you know them. If a photo has a photographer\u2019s watermark, name the photographer.',
  'Keep it appropriate for a public gallery. No nudity or graphic content.',
  'No spam, no advertising posts, and no pretending to be someone else.',
  'Be kind. This is a community built on people sharing work they are proud of.',
  'Cosplay submissions must have the first photo be a solo shot. The photos after that may be group shots.',
  'Armory submissions must show only the prop in the cover photo. The prop can be a weapon, armor, a mask, or an accessory.',
];

export default function FaqPage() {
  return (
    <>
      <h2>FAQ &amp; Rules</h2>
      <div className="prose">
        <h3 style={{ marginTop: 0 }}>Frequently asked questions</h3>
        {FAQ.map((item) => (
          <div key={item.q} className="faq-item">
            <h4>{item.q}</h4>
            <p>{item.a}</p>
          </div>
        ))}
        <h3>Rules</h3>
        <ul>
          {RULES.map((rule) => (
            <li key={rule.slice(0, 32)}>{rule}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
