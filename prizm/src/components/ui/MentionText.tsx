import { Fragment } from 'react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { splitTextWithMentions } from '../../utils/mentions.ts';

interface MentionTextProps {
  text?: string | null;
  mentionedUsernames?: string[] | null;
  className?: string;
}

/**
 * Render plain text with interactive `@username` links for verified existing
 * non-suspended profiles only. Highlighted in the active accent color (`var(--accent)`).
 */
export function MentionText({
  text,
  mentionedUsernames,
  className = '',
}: MentionTextProps) {
  const { openUserProfile } = usePrizm();
  const value = String(text ?? '');
  if (!value) return null;

  const segments = splitTextWithMentions(value, mentionedUsernames);
  if (segments.length === 0) return null;

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <Fragment key={idx}>{seg.value}</Fragment>;
        }
        return (
          <button
            key={`${seg.handle}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openUserProfile(seg.handle);
            }}
            className="inline font-medium text-[var(--accent)] hover:underline cursor-pointer bg-transparent border-0 p-0 m-0 align-baseline"
            title={`View @${seg.handle}'s profile`}
          >
            {seg.raw}
          </button>
        );
      })}
    </span>
  );
}
