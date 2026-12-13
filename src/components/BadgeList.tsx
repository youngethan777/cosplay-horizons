import type { Badge } from '@/lib/badges';
import BadgeIcon from '@/components/BadgeIcon';

/**
 * Renders a set of badges with their icons, names, and attainment
 * text. Earned badges are in full color; locked ones use the muted
 * version of the same icon. `progress` optionally maps a badge id to
 * a short progress line like "7 of 10 unique characters".
 */
export default function BadgeList({
  badges,
  progress,
  showLocked = true,
}: {
  badges: Badge[];
  progress?: Record<string, string>;
  showLocked?: boolean;
}) {
  const visible = showLocked ? badges : badges.filter((b) => b.earned);
  if (visible.length === 0) {
    return <p className="count">No badges yet. The first one comes with the first character.</p>;
  }
  return (
    <ul className="badge-list">
      {visible.map((badge) => (
        <li
          key={badge.id}
          className={badge.earned ? 'badge-item earned' : 'badge-item locked'}
        >
          <BadgeIcon badgeId={badge.id} earned={badge.earned} size={52} />
          <div>
            <strong>{badge.name}</strong>
            <p>{badge.text}</p>
            {progress?.[badge.id] && (
              <p className="count">{progress[badge.id]}</p>
            )}
            <p className="count">{badge.earned ? 'Earned' : 'Not earned yet'}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
