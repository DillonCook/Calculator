import { useState } from 'react';

export function SettingsGlyph({ account, photo, initials }: { account?: string; photo: string | null; initials: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!account) return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M5 7.5h14M5 12h14M5 16.5h14" strokeLinecap="round" />
    </svg>
  );
  return (
    <span role="img" aria-label={account} className="settings-portrait">
      {photo && photo !== failedUrl
        ? <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(photo)} />
        : initials}
    </span>
  );
}
