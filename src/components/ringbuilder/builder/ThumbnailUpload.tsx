'use client';

import { useRef, useState } from 'react';
import { removeOptionAsset } from '@/app/(rc)/app/builder/actions';

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Replaces one platform thumbnail with the jeweler's own photograph. The file
 * goes to a server route that validates and converts it — the browser never
 * touches storage credentials.
 */
export function ThumbnailUpload({
  stepId,
  optionId,
  hasCustom,
  busy,
  onBusyChange,
  onUploaded,
}: {
  stepId: string;
  optionId: string;
  hasCustom: boolean;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onUploaded: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);

    if (file.size > MAX_BYTES) {
      setError('Under 2MB please');
      return;
    }

    onBusyChange(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('stepId', stepId);
      body.append('optionId', optionId);

      const response = await fetch('/api/upload/thumbnail', { method: 'POST', body });
      const payload = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !payload.url) {
        setError(payload.error ?? 'Upload failed');
        return;
      }

      onUploaded(payload.url);
    } catch {
      setError('Upload failed');
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <div className="mt-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = '';
        }}
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="text-[0.6875rem] text-rb-gold underline underline-offset-2 disabled:opacity-50"
        >
          {busy ? 'Uploading…' : hasCustom ? 'Replace photo' : 'Upload your own'}
        </button>
        {hasCustom && !busy && (
          <button
            type="button"
            onClick={async () => {
              onBusyChange(true);
              await removeOptionAsset(stepId, optionId);
              onUploaded(null);
              onBusyChange(false);
            }}
            className="text-[0.6875rem] text-rb-taupe underline underline-offset-2"
          >
            Remove
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-[0.6875rem] text-[#9B4A3C]">{error}</p>}
    </div>
  );
}
