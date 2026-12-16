'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { accountFetch, getBrowserSupabase } from '@/lib/auth-client';
import type { AccountMessage, Profile } from '@/lib/types';
import { cosplayPath } from '@/lib/urls';
import type { Badge } from '@/lib/badges';
import BadgeList from '@/components/BadgeList';
import ArmoryForm from '@/components/ArmoryForm';
import AvatarCropper from '@/components/AvatarCropper';
import BannerCropper from '@/components/BannerCropper';
import { buildSocialUrl } from '@/components/SubmitForm';

type OwnLook = {
  id: number;
  character: string;
  series: string;
  mainSeries: string | null;
  event: string | null;
  date: string | null;
  status: string;
  photoUrls: string[];
  variantType: string;
  variantLabel: string | null;
  description: string | null;
  isOc: boolean;
  flareFirst: boolean;
  flareFavorite: boolean;
  pendingChanges: Record<string, unknown> | null;
  postCheckStatus: string;
  deletedAt: string | null;
};

type MeData = {
  profile: Profile;
  looks: OwnLook[];
  messages: AccountMessage[];
  armoryPosts: Record<string, unknown>[];
  articles: Record<string, unknown>[];
  groupPhotos: Record<string, unknown>[];
  badges: Badge[];
  stats: { uniqueCharacterCount: number; maxVariantCount: number; liveLookCount: number };
};

const TABS = [
  'My Looks',
  'Claim Looks',
  'Messages',
  'Group Photos',
  'Armory',
  'Articles',
  'Badges',
  'Settings',
] as const;
type Tab = (typeof TABS)[number];

export default function AccountDashboard() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [me, setMe] = useState<MeData | null>(null);
  const [tab, setTab] = useState<Tab>('My Looks');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRetry = false) => {
    const client = getBrowserSupabase();
    if (!client) {
      setLoading(false);
      return;
    }
    const { data } = await client.auth.getSession();
    if (!data.session) {
      setLoading(false);
      setSignedIn(false);
      return;
    }
    setSignedIn(true);
    const res = await accountFetch('/api/account/me');
    const json = await res.json().catch(() => ({}));
    if (json.profile === null) {
      setNeedsProfile(true);
    } else if (json.profile) {
      setMe(json as MeData);
      setError(null);
    } else if (!res.ok) {
      if (!isRetry) {
        // A first load right after sign up or email confirmation can
        // fail once while the new session settles. Wait a moment and
        // try once more before showing an error.
        setTimeout(() => {
          void load(true);
        }, 800);
        return;
      }
      setError(json.error || 'Could not load your account.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <p className="success" role="status">
        Fetching your account info…
      </p>
    );
  }

  if (!signedIn) {
    return (
      <div className="prose">
        <h2 style={{ marginTop: 0 }}>My Account</h2>
        <p>You are not logged in.</p>
        <p>
          <Link className="btn" href="/login">Log in</Link>{' '}
          <Link className="btn secondary" href="/signup">Create an account</Link>
        </p>
      </div>
    );
  }

  if (needsProfile) {
    return <CreateProfile onDone={() => { setNeedsProfile(false); load(); }} />;
  }

  if (!me) {
    return (
      <div className="prose">
        <h2 style={{ marginTop: 0 }}>My Account</h2>
        <p className="success" role="status">
          Fetching your account info is taking longer than usual. This
          is on our end, not something you did. Give it another try.
        </p>
        <p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setError(null);
              setLoading(true);
              load();
            }}
          >
            Try again
          </button>
        </p>
      </div>
    );
  }

  const profile = me.profile;

  if (profile.deletedAt) {
    return <RestorePanel profile={profile} onRestored={load} />;
  }

  const unread = me.messages.filter((m) => !m.readAt).length;

  // The Claim Looks tab only shows until the account has claimed.
  // Claiming is the first thing a guest turned account holder needs,
  // so it sits right after My Looks, and once it is done the tab
  // gets out of the way.
  const visibleTabs: Tab[] = profile.claimVerifiedAt
    ? TABS.filter((t) => t !== 'Claim Looks')
    : [...TABS];
  const activeTab: Tab = visibleTabs.includes(tab) ? tab : 'My Looks';

  return (
    <>
      <div className="profile-head">
        {profile.avatarUrl ? (
          <img className="avatar" src={profile.avatarUrl} alt="" width={96} height={96} />
        ) : (
          <span className="profile-hit-initial big-initial" aria-hidden="true">
            {profile.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <h2 style={{ margin: 0 }}>{profile.displayName}</h2>
          <p className="count" style={{ margin: 0 }}>
            {me.stats.liveLookCount} live looks · {me.stats.uniqueCharacterCount} unique characters
            {profile.profilePublic && me.stats.liveLookCount > 0 && (
              <> · <Link href={`/cosplayer/${profile.slug}`}>View my public profile</Link></>
            )}
          </p>
        </div>
      </div>

      <div className="filters" role="tablist" aria-label="Account sections">
        {visibleTabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={activeTab === t}
            aria-pressed={activeTab === t}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Messages' && unread > 0 ? ` (${unread})` : ''}
          </button>
        ))}
      </div>

      {activeTab === 'My Looks' && (
        <LooksTab looks={me.looks} reload={load} />
      )}
      {activeTab === 'Claim Looks' && !profile.claimVerifiedAt && (
        <ClaimFlow profile={profile} reload={load} />
      )}
      {activeTab === 'Messages' && (
        <MessagesTab messages={me.messages} reload={load} />
      )}
      {activeTab === 'Group Photos' && (
        <GroupPhotosTab photos={me.groupPhotos} reload={load} />
      )}
      {activeTab === 'Armory' && (
        <ArmoryTab posts={me.armoryPosts} looks={me.looks} reload={load} />
      )}
      {activeTab === 'Articles' && (
        <ArticlesTab articles={me.articles} reload={load} />
      )}
      {activeTab === 'Badges' && (
        <div>
          <BadgeList badges={me.badges} />
          <p>
            <Link href="/badges">See all badges and how to earn them</Link>
          </p>
        </div>
      )}
      {activeTab === 'Settings' && (
        <SettingsTab profile={profile} reload={load} />
      )}
    </>
  );
}

function CreateProfile({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await accountFetch('/api/account/me', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: name.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not create your profile.');
      return;
    }
    onDone();
  }
  return (
    <form className="stack" onSubmit={submit}>
      <h2 style={{ margin: 0 }}>Finish your profile</h2>
      <p className="count">
        One last step: pick the display name your cosplays will be
        credited with.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Cosplayer display name
        <span className="hint">Use your cosplay name, not your real name, if you prefer.</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Camel Cosplays" />
      </label>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save my profile'}
      </button>
    </form>
  );
}

function RestorePanel({ profile, onRestored }: { profile: Profile; onRestored: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function restore() {
    setBusy(true);
    const res = await accountFetch('/api/account/restore', { method: 'POST' });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not restore your account.');
      return;
    }
    onRestored();
  }
  return (
    <div className="prose">
      <h2 style={{ marginTop: 0 }}>Your account is scheduled for deletion</h2>
      <p>
        {profile.displayName}, this account was deleted on{' '}
        {profile.deletedAt ? new Date(profile.deletedAt).toLocaleDateString() : ''}.
        Deleted accounts can be restored within 30 days.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" onClick={restore} disabled={busy}>
        {busy ? 'Restoring…' : 'Restore my account'}
      </button>
    </div>
  );
}

function statusChip(look: OwnLook): string {
  if (look.deletedAt) return 'Deleted, restorable for 30 days';
  if (look.status === 'hidden') return 'Hidden';
  if (look.postCheckStatus === 'pending') return 'Live, check pending';
  if (look.pendingChanges) return 'Live, edit waiting for review';
  return 'Live';
}

function LooksTab({ looks, reload }: { looks: OwnLook[]; reload: () => void }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(id: number, action: string, extra: Record<string, unknown> = {}) {
    setError(null);
    const res = await accountFetch(`/api/account/cosplays/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || 'That did not work. Please try again.');
      return;
    }
    reload();
  }

  return (
    <div>
      <p>
        <Link className="btn" href="/submit">Post a new cosplay</Link>
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {looks.length === 0 && (
        <p className="count">No looks yet. Post your first cosplay to get started.</p>
      )}
      <ul className="own-list">
        {looks.map((look) => (
          <li key={look.id} className="own-item">
            {look.photoUrls[0] && (
              <img src={look.photoUrls[0]} alt="" width={54} height={72} />
            )}
            <div className="own-main">
              <strong>{look.character}</strong>
              <span className="count">
                {' '}· {look.series} · {statusChip(look)}
              </span>
              <div className="own-actions">
                <Link href={cosplayPath(look)}>View</Link>
                {!look.deletedAt && (
                  <>
                    <button type="button" onClick={() => setEditingId(editingId === look.id ? null : look.id)}>
                      Edit
                    </button>
                    {look.status === 'approved' ? (
                      <button type="button" onClick={() => act(look.id, 'hide')}>Hide</button>
                    ) : (
                      <button type="button" onClick={() => act(look.id, 'unhide')}>Unhide</button>
                    )}
                    <label>
                      <input
                        type="checkbox"
                        checked={look.flareFirst}
                        onChange={(e) => act(look.id, 'flare', { kind: 'first', on: e.target.checked })}
                      />{' '}
                      First Cosplay flare
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={look.flareFavorite}
                        onChange={(e) => act(look.id, 'flare', { kind: 'favorite', on: e.target.checked })}
                      />{' '}
                      Favorite flare
                    </label>
                    <button type="button" onClick={() => act(look.id, 'delete')}>Delete</button>
                  </>
                )}
                {look.deletedAt && (
                  <button type="button" onClick={() => act(look.id, 'restore')}>Restore</button>
                )}
              </div>
              {editingId === look.id && (
                <LookEditor look={look} onSaved={reload} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LookEditor({ look, onSaved }: { look: OwnLook; onSaved: () => void }) {
  const [fields, setFields] = useState({
    character: look.character,
    series: look.series,
    mainSeries: look.mainSeries ?? '',
    event: look.event ?? '',
    date: look.date ?? '',
    description: look.description ?? '',
    isOc: look.isOc,
  });
  const [order, setOrder] = useState<string[]>(look.photoUrls);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function move(i: number, dir: -1 | 1) {
    setOrder((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    const res = await accountFetch(`/api/account/cosplays/${look.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, photoUrls: order }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not save.');
      return;
    }
    setMessage(json.message || 'Saved.');
    onSaved();
  }

  async function addPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const data = new FormData();
    Array.from(list).forEach((f) => data.append('photo', f));
    setBusy(true);
    const res = await accountFetch(`/api/account/cosplays/${look.id}/photos`, {
      method: 'POST',
      body: data,
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not add those photos.');
      return;
    }
    setMessage(json.message || 'Photos added.');
    onSaved();
  }

  return (
    <div className="editor">
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <div className="editor-grid">
        <label>Character or OC name
          <input value={fields.character} onChange={(e) => setFields({ ...fields, character: e.target.value })} />
        </label>
        <label>Series or genre
          <input value={fields.series} onChange={(e) => setFields({ ...fields, series: e.target.value })} />
        </label>
        <label>Main series
          <input value={fields.mainSeries} onChange={(e) => setFields({ ...fields, mainSeries: e.target.value })} />
        </label>
        <label>Event
          <input value={fields.event} onChange={(e) => setFields({ ...fields, event: e.target.value })} />
        </label>
        <label>Date
          <input value={fields.date} onChange={(e) => setFields({ ...fields, date: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={fields.isOc} onChange={(e) => setFields({ ...fields, isOc: e.target.checked })} />
          <span>Original character</span>
        </label>
      </div>
      <label>Description
        <textarea
          rows={3}
          maxLength={1000}
          value={fields.description}
          onChange={(e) => setFields({ ...fields, description: e.target.value })}
        />
      </label>
      <p className="count">
        Photo order. The first photo is the cover. Changing the cover
        waits for the regular check; other changes go live at once.
      </p>
      <div className="preview-list">
        {order.map((url, i) => (
          <div className="preview-item" key={url}>
            <img src={url} alt={`Photo ${i + 1}`} />
            <div className="meta">
              <p>{i === 0 && <span className="cover-tag">Cover</span>} Photo {i + 1}</p>
            </div>
            <div className="actions">
              {i > 0 && <button type="button" className="btn secondary" onClick={() => move(i, -1)}>↑ Move up</button>}
              {i < order.length - 1 && <button type="button" className="btn secondary" onClick={() => move(i, 1)}>↓ Move down</button>}
            </div>
          </div>
        ))}
      </div>
      <label>
        Add photos (up to 5 total)
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={addPhotos} />
      </label>
      <p>
        <button type="button" className="btn" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </p>
      <CreditEditor look={look} onSaved={onSaved} />
    </div>
  );
}

function CreditEditor({ look, onSaved }: { look: OwnLook; onSaved: () => void }) {
  const [cosplayer, setCosplayer] = useState('');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    const body: Record<string, unknown> = {};
    if (cosplayer.trim()) body.cosplayer = cosplayer.trim();
    if (link.trim()) body.instagramUrl = link.trim();
    if (Object.keys(body).length === 0) {
      setError('Type a new name or link first.');
      return;
    }
    const res = await accountFetch(`/api/account/cosplays/${look.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || 'Could not save.');
      return;
    }
    setMessage('Saved. Credit changes go live after the regular check.');
    onSaved();
  }
  return (
    <fieldset className="variant">
      <legend>Change the credit on this look</legend>
      <p className="count">
        Credit changes are checked before they go live, so the wrong
        person is never credited by mistake.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <label>New display name on this look
        <input value={cosplayer} onChange={(e) => setCosplayer(e.target.value)} placeholder="Leave blank to keep" />
      </label>
      <label>New social link on this look
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Leave blank to keep" />
      </label>
      <button type="button" className="btn secondary" onClick={save}>
        Send credit change for review
      </button>
    </fieldset>
  );
}

function MessagesTab({ messages, reload }: { messages: AccountMessage[]; reload: () => void }) {
  async function markRead(id: string) {
    await accountFetch(`/api/account/messages/${id}/read`, { method: 'POST' });
    reload();
  }
  if (messages.length === 0) {
    return <p className="count">No messages. Check results and claim updates will show up here.</p>;
  }
  return (
    <ul className="message-list">
      {messages.map((m) => (
        <li key={m.id} className={m.readAt ? 'message read' : 'message unread'}>
          <strong>{m.subject}</strong>
          <p>{m.body}</p>
          <p className="count">
            {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
            {!m.readAt && (
              <>
                {' '}· <button type="button" onClick={() => markRead(m.id)}>Mark as read</button>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

function GroupPhotosTab({ photos, reload }: { photos: Record<string, unknown>[]; reload: () => void }) {
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('photo', file);
    data.append('caption', caption);
    const res = await accountFetch('/api/account/group-photos', { method: 'POST', body: data });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || 'Could not add that photo.');
      return;
    }
    setCaption('');
    reload();
  }
  async function remove(id: unknown) {
    await accountFetch(`/api/account/group-photos/${id}`, { method: 'DELETE' });
    reload();
  }
  return (
    <div>
      <p className="count">
        Your group photo album lives on your profile. These photos never
        appear on the homepage, in the carousel, or in search.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="stack" onSubmit={(e) => e.preventDefault()}>
        <label>Caption (optional)
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. Our Trails group at Anime Expo" />
        </label>
        <label>Add a group photo
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} />
        </label>
      </form>
      <div className="group-grid">
        {photos.map((p) => (
          <figure key={String(p.id)} className="group-photo">
            <img src={String(p.photo_url)} alt={String(p.caption ?? 'Group photo')} />
            {p.caption ? <figcaption>{String(p.caption)}</figcaption> : null}
            <button type="button" className="btn secondary" onClick={() => remove(p.id)}>
              Remove
            </button>
          </figure>
        ))}
      </div>
      {photos.length === 0 && <p className="count">No group photos yet.</p>}
    </div>
  );
}

function ArmoryTab({
  posts,
  looks,
  reload,
}: {
  posts: Record<string, unknown>[];
  looks: OwnLook[];
  reload: () => void;
}) {
  async function remove(id: unknown) {
    await accountFetch(`/api/account/armory/${id}`, { method: 'DELETE' });
    reload();
  }
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Post a prop</h3>
      <ArmoryForm
        ownLooks={looks
          .filter((l) => !l.deletedAt)
          .map((l) => ({ id: l.id, character: l.character, series: l.series }))}
      />
      <h3>Your Armory posts</h3>
      {posts.length === 0 && <p className="count">No Armory posts yet.</p>}
      <ul className="own-list">
        {posts.map((p) => (
          <li key={String(p.id)} className="own-item">
            {Array.isArray(p.photo_urls) && p.photo_urls[0] ? (
              <img src={String(p.photo_urls[0])} alt="" width={54} height={72} />
            ) : null}
            <div className="own-main">
              <strong>{String(p.prop_name)}</strong>
              <span className="count">
                {' '}· {String(p.prop_type)}
                {p.post_check_status === 'pending' ? ' · Live, check pending' : ''}
              </span>
              <div className="own-actions">
                <Link href={`/armory/${String(p.id)}`}>View</Link>
                <button type="button" onClick={() => remove(p.id)}>Delete</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ArticlesTab({ articles, reload }: { articles: Record<string, unknown>[]; reload: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await accountFetch('/api/account/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), body: body.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || 'Could not publish your article.');
      return;
    }
    setTitle('');
    setBody('');
    reload();
  }
  async function remove(id: unknown) {
    await accountFetch(`/api/account/articles/${id}`, { method: 'DELETE' });
    reload();
  }
  return (
    <div>
      <form className="stack" onSubmit={create}>
        <h3 style={{ margin: 0 }}>Write an article</h3>
        {error && <p className="error" role="alert">{error}</p>}
        <label>Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. How I built my first shield" />
        </label>
        <label>Text
          <textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} required />
        </label>
        <button className="btn" type="submit">Publish article</button>
      </form>
      <h3>Your articles</h3>
      {articles.length === 0 && <p className="count">No articles yet.</p>}
      <ul className="own-list">
        {articles.map((a) => (
          <li key={String(a.id)} className="own-item">
            <div className="own-main">
              <strong>{String(a.title)}</strong>
              <div className="own-actions">
                <button type="button" onClick={() => remove(a.id)}>Delete</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SettingsTab({ profile, reload }: { profile: Profile; reload: () => void }) {
  return (
    <div className="settings-grid">
      <ProfileSettings profile={profile} reload={reload} />
      <DeleteAccount />
    </div>
  );
}

type StagedMedia = { blob: Blob; url: string };

function ProfileSettings({ profile, reload }: { profile: Profile; reload: () => void }) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // A picked profile picture or banner opens its drag to position
  // editor first (AvatarCropper / BannerCropper). Confirming the
  // framing only STAGES the cropped image here: nothing uploads
  // until Save settings is pressed, so the holder can check the
  // live preview below first and discard a staged image instead.
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [stagedAvatar, setStagedAvatar] = useState<StagedMedia | null>(null);
  const [stagedBanner, setStagedBanner] = useState<StagedMedia | null>(null);
  // Mirror of the staged object URLs so they can all be revoked
  // when the settings tab unmounts, whichever state they are in.
  const stagedUrlsRef = useRef<{ avatar: string | null; banner: string | null }>({
    avatar: null,
    banner: null,
  });

  useEffect(() => {
    const urls = stagedUrlsRef.current;
    return () => {
      if (urls.avatar) URL.revokeObjectURL(urls.avatar);
      if (urls.banner) URL.revokeObjectURL(urls.banner);
    };
  }, []);

  function closeAvatarEditor() {
    setAvatarFile(null);
    // Clear the input so picking the same file again reopens it.
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  }

  function closeBannerEditor() {
    setBannerFile(null);
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  }

  function stageMedia(kind: 'avatar' | 'banner', blob: Blob) {
    const url = URL.createObjectURL(blob);
    const prev = stagedUrlsRef.current[kind];
    if (prev) URL.revokeObjectURL(prev);
    stagedUrlsRef.current[kind] = url;
    if (kind === 'avatar') setStagedAvatar({ blob, url });
    else setStagedBanner({ blob, url });
  }

  function discardStaged(kind: 'avatar' | 'banner') {
    const prev = stagedUrlsRef.current[kind];
    if (prev) URL.revokeObjectURL(prev);
    stagedUrlsRef.current[kind] = null;
    if (kind === 'avatar') setStagedAvatar(null);
    else setStagedBanner(null);
  }

  function clearStaged() {
    discardStaged('avatar');
    discardStaged('banner');
  }

  function confirmAvatar(blob: Blob) {
    stageMedia('avatar', blob);
    closeAvatarEditor();
  }

  function confirmBanner(blob: Blob) {
    stageMedia('banner', blob);
    closeBannerEditor();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const res = await accountFetch('/api/account/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim(), bio }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Could not save.');
        return;
      }
      // Staged photos upload as part of the save, avatar first,
      // then the banner. If one fails, uploadMedia has already
      // set the error and the staged image stays staged so the
      // holder can fix the problem and press save again.
      if (stagedAvatar) {
        const file = new File([stagedAvatar.blob], 'avatar.jpg', { type: 'image/jpeg' });
        if (!(await uploadMedia('avatar', file))) return;
      }
      if (stagedBanner) {
        const file = new File([stagedBanner.blob], 'banner.jpg', { type: 'image/jpeg' });
        if (!(await uploadMedia('banner', file))) return;
      }
      clearStaged();
      setMessage('Saved.');
      reload();
    } finally {
      setSaving(false);
    }
  }

  // Uploads one photo through the media route. Returns true on
  // success; on failure it sets the error line and returns false
  // so the caller can stop and keep any staged image in place.
  async function uploadMedia(kind: 'avatar' | 'banner', file: File | null): Promise<boolean> {
    if (!file) return false;
    const data = new FormData();
    data.append('kind', kind);
    data.append('photo', file);
    const res = await accountFetch('/api/account/media', { method: 'POST', body: data });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || 'Could not save that photo.');
      return false;
    }
    return true;
  }

  async function toggle(field: string, value: boolean) {
    await accountFetch('/api/account/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    });
    reload();
  }

  // The preview shows the staged photo when there is one, and the
  // saved photo otherwise, with the name and bio read live from
  // the form fields above as the holder types.
  const previewAvatarUrl = stagedAvatar?.url ?? profile.avatarUrl;
  const previewBannerUrl = stagedBanner?.url ?? profile.bannerUrl;
  const previewName = displayName.trim() || profile.displayName;

  return (
    <form className="stack" onSubmit={save}>
      <h3 style={{ margin: 0 }}>Profile settings</h3>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <label>Display name
        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
      </label>
      <label>Bio (optional)
        <span className="hint">Up to 500 characters.</span>
        <textarea rows={3} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} />
        <span className="count">{bio.length} of 500</span>
      </label>
      <label>Profile picture
        <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)} />
      </label>
      {avatarFile && (
        <AvatarCropper file={avatarFile} onCancel={closeAvatarEditor} onConfirm={confirmAvatar} />
      )}
      {stagedAvatar && (
        <p className="count" style={{ margin: 0 }}>
          New profile picture ready to save.{' '}
          <button type="button" className="link-btn" onClick={() => discardStaged('avatar')}>
            Discard
          </button>
        </p>
      )}
      <label>Banner picture
        <input ref={bannerInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)} />
      </label>
      {bannerFile && (
        <BannerCropper file={bannerFile} onCancel={closeBannerEditor} onConfirm={confirmBanner} />
      )}
      {stagedBanner && (
        <p className="count" style={{ margin: 0 }}>
          New banner ready to save.{' '}
          <button type="button" className="link-btn" onClick={() => discardStaged('banner')}>
            Discard
          </button>
        </p>
      )}
      <div className="profile-preview">
        <h4>Profile preview</h4>
        <div className="profile-banner-row">
          <div className="profile-identity">
            {previewAvatarUrl ? (
              <img className="avatar large" src={previewAvatarUrl} alt="" width={144} height={144} />
            ) : (
              <span className="profile-hit-initial big-initial" aria-hidden="true">
                {previewName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <h2>{previewName}</h2>
            {profile.socialUrl && (
              <p className="count">
                <a href={profile.socialUrl} target="_blank" rel="noreferrer">
                  {profile.socialUrl.replace(/^https?:\/\/(www\.)?/i, '')}
                </a>
              </p>
            )}
          </div>
          {previewBannerUrl && (
            <div className="profile-banner">
              <img src={previewBannerUrl} alt="" />
            </div>
          )}
        </div>
        {bio.trim() && <p className="profile-bio">{bio}</p>}
        <p className="count" style={{ margin: 0 }}>
          This is how your profile will look. Changes are not live until you save.
        </p>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={profile.profilePublic}
          onChange={(e) => toggle('profilePublic', e.target.checked)}
        />
        <span>Public profile is on. Turn it off to hide your profile page.</span>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={!profile.mostCosplayedOff}
          onChange={(e) => toggle('mostCosplayedOff', !e.target.checked)}
        />
        <span>Show the Most Cosplayed flare on my looks.</span>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={!profile.mostRecentOff}
          onChange={(e) => toggle('mostRecentOff', !e.target.checked)}
        />
        <span>Show the Most Recent Cosplay flare on my looks.</span>
      </label>
      <button className="btn" type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Save settings'}
      </button>
      {profile.profilePublic && (
        <p className="count">
          Your profile page: <Link href={`/cosplayer/${profile.slug}`}>/cosplayer/{profile.slug}</Link>
        </p>
      )}
      {profile.claimVerifiedAt && (
        <p className="count">
          Linked social account:{' '}
          {profile.socialUrl ? (
            <a href={profile.socialUrl} target="_blank" rel="noreferrer">{profile.socialUrl}</a>
          ) : (
            'linked'
          )}
        </p>
      )}
    </form>
  );
}

const CLAIM_PLATFORMS = [
  'instagram',
  'tiktok',
  'x',
  'youtube',
  'facebook',
  'bluesky',
  'other',
] as const;

function ClaimFlow({ profile, reload }: { profile: Profile; reload: () => void }) {
  const [platform, setPlatform] = useState<(typeof CLAIM_PLATFORMS)[number]>('instagram');
  const [handle, setHandle] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function getCode() {
    setBusy(true);
    const res = await accountFetch('/api/account/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not create a claim code.');
      return;
    }
    setCode(json.code);
    setMessage('Code created. Save it somewhere safe, then claim your looks below.');
  }

  async function verify() {
    setBusy(true);
    setError(null);
    const socialUrl = buildSocialUrl(platform, handle);
    const res = await accountFetch('/api/account/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', socialUrl, platform }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'That claim did not go through.');
      return;
    }
    setMessage(json.message || 'Done.');
    reload();
  }

  if (profile.claimVerifiedAt) {
    return (
      <div className="prose">
        <h3 style={{ marginTop: 0 }}>Claimed social account</h3>
        <p>
          Your account is linked to{' '}
          {profile.socialUrl ? (
            <a href={profile.socialUrl} target="_blank" rel="noreferrer">{profile.socialUrl}</a>
          ) : (
            'your social account'
          )}
          . Guest looks credited to it are linked to you.
        </p>
      </div>
    );
  }

  return (
    <div className="prose">
      <h3 style={{ marginTop: 0 }}>Claim your guest looks</h3>
      <p>
        Posted as a guest before? Link the social account those looks
        credit, and they become yours to manage. The site gives you a
        short claim code. Save it somewhere safe: it is the proof this
        claim is yours if it is ever disputed. We never ask for your
        social media password.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <ol>
        <li>Pick your platform and type your handle.</li>
        <li>Get your claim code and save it somewhere safe.</li>
        <li>Claim your looks. They link to your account right away.</li>
      </ol>
      <form className="stack" onSubmit={(e) => e.preventDefault()} style={{ border: 0, padding: 0 }}>
        <label>Platform
          <select value={platform} onChange={(e) => setPlatform(e.target.value as typeof platform)}>
            {CLAIM_PLATFORMS.map((p) => (
              <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        </label>
        <label>{platform === 'other' ? 'Full link' : 'Handle'}
          <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={platform === 'other' ? 'example.com/yourpage' : '@yourhandle'} />
        </label>
        {!code ? (
          <button type="button" className="btn" onClick={getCode} disabled={busy}>
            {busy ? 'Working…' : 'Get my claim code'}
          </button>
        ) : (
          <>
            <p style={{ fontSize: '1.15rem' }}>
              Your claim code: <strong>{code}</strong>
            </p>
            <p>
              <strong>Save this code somewhere safe before you claim.</strong>{' '}
              It is the proof this claim is yours if it is ever disputed,
              and it cannot be shown again.
            </p>
            <button type="button" className="btn" onClick={verify} disabled={busy}>
              {busy ? 'Working…' : 'Claim my looks'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

function DeleteAccount() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function del(mode: 'leave' | 'delete-all') {
    const label =
      mode === 'leave'
        ? 'Close your account and leave your looks up as guest posts?'
        : 'Close your account and delete everything with it?';
    if (!window.confirm(`${label} You can restore the account within 30 days.`)) return;
    setBusy(true);
    const res = await accountFetch('/api/account/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || 'Could not delete your account.');
      return;
    }
    const client = getBrowserSupabase();
    if (client) await client.auth.signOut();
    window.location.href = '/';
  }
  return (
    <div className="prose danger-zone">
      <h3 style={{ marginTop: 0 }}>Delete my account</h3>
      <p>
        Pick what happens to your looks. Either way, the account can be
        restored within 30 days.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="confirmation-actions">
        <button type="button" className="btn secondary" onClick={() => del('leave')} disabled={busy}>
          Delete account, keep my looks as guest posts
        </button>
        <button type="button" className="btn secondary" onClick={() => del('delete-all')} disabled={busy}>
          Delete account and everything
        </button>
      </div>
    </div>
  );
}
