'use client';

import { useEffect, useRef, useState } from 'react';
import { accountFetch } from '@/lib/auth-client';
import { PROP_TYPES, propTypeLabel } from '@/lib/types';
import { DESCRIPTION_MAX_LENGTH } from '@/lib/uploads-shared';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_PHOTOS = 5;

// Post a prop to the Armory. Account holders only; the parent page
// only renders this form for a signed in holder with a profile.

export default function ArmoryForm({
  ownLooks,
}: {
  ownLooks: { id: number; character: string; series: string }[];
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [description, setDescription] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => previews.forEach((p) => URL.revokeObjectURL(p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    const valid = list.filter((f) => ALLOWED_TYPES.includes(f.type));
    if (valid.length !== list.length) {
      setError('Please use JPG, PNG, WebP, or GIF photos.');
    }
    const next = [...files, ...valid].slice(0, MAX_PHOTOS);
    setFiles(next);
    setPreviews((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p));
      return next.map((f) => URL.createObjectURL(f));
    });
    e.target.value = '';
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    if (files.length === 0) {
      setError('Please upload at least one photo of the prop.');
      return;
    }
    if (!data.get('consent')) {
      setError('Please tick the confirmation box to post.');
      return;
    }
    data.delete('photo');
    for (const file of files) data.append('photo', file);
    data.set('description', description.trim());
    setBusy(true);
    try {
      const res = await accountFetch('/api/account/armory', {
        method: 'POST',
        body: data,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Something went wrong. Please try again.');
        return;
      }
      form.reset();
      setFiles([]);
      setPreviews((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p));
        return [];
      });
      setDescription('');
      setDone(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="confirmation" role="status">
        <h2>Your prop is in the Armory</h2>
        <p>
          Thanks, your Armory post is live now. It will still go through
          the regular check, and we will message your account if anything
          needs fixing.
        </p>
        <div className="confirmation-actions">
          <button type="button" className="btn" onClick={() => setDone(false)}>
            Post another prop
          </button>
          <a className="btn secondary" href="/armory">
            Back to the Armory
          </a>
        </div>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={onSubmit} ref={formRef}>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Photos of the prop
        <span className="hint">
          Up to {MAX_PHOTOS} photos. The cover photo must show only the
          prop. You can appear in the photos after the cover.
        </span>
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          onChange={onFiles}
          required={files.length === 0}
        />
      </label>
      {previews.length > 0 && (
        <div className="preview-list" aria-label="Photos to post">
          {previews.map((src, i) => (
            <div className="preview-item" key={src}>
              <img src={src} alt={`Preview ${i + 1}`} />
              <div className="meta">
                <p>{i === 0 && <span className="cover-tag">Cover</span>} Photo {i + 1}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <label>
        Prop name
        <input name="propName" required placeholder="e.g. Legendary Shield" />
      </label>
      <label>
        Prop type
        <select name="propType" required defaultValue="weapon">
          {PROP_TYPES.map((t) => (
            <option key={t} value={t}>
              {propTypeLabel(t)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Character it belongs to (optional)
        <input name="character" placeholder="e.g. Naofumi Iwatani" />
      </label>
      <label>
        Series (optional)
        <input name="series" placeholder="e.g. The Rising of the Shield Hero" />
      </label>
      <label>
        Link to one of your looks (optional)
        <select name="cosplayId" defaultValue="">
          <option value="">No link</option>
          {ownLooks.map((look) => (
            <option key={look.id} value={look.id}>
              {look.character}, {look.series}
            </option>
          ))}
        </select>
      </label>
      <label>
        Description (optional)
        <span className="hint">
          How it was made, what it is made of, anything like that. Up to{' '}
          {DESCRIPTION_MAX_LENGTH} characters.
        </span>
        <textarea
          rows={3}
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <span className="count">{description.length} of {DESCRIPTION_MAX_LENGTH}</span>
      </label>
      <label className="check">
        <input type="checkbox" name="consent" required />
        <span>
          I confirm this is my prop and I understand Cosplay Horizons will
          show it publicly with credit, and will remove it if I ask.
        </span>
      </label>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Posting…' : 'Post to the Armory'}
      </button>
      <p className="count">Account posts go live right away and are checked after posting.</p>
    </form>
  );
}
