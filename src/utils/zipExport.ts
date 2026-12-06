import JSZip from 'jszip';

const rawTextModules = import.meta.glob(
  [
    '/src/**/*.ts',
    '/src/**/*.tsx',
    '/src/**/*.css',
    '/supabase/*.sql',
    '/index.html',
    '/package.json',
    '/tsconfig.json',
    '/vite.config.ts',
    '/README.md',
    '/metadata.json',
    '/.env.example',
    '/firestore.rules',
    '/firebase-blueprint.json',
    '/firebase-applet-config.json',
    '/eslint.config.js',
  ],
  { query: '?raw', import: 'default' }
);

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function downloadProjectZip(): Promise<{ sourceCount: number }> {
  const filename = 'smartmiz-education-system.zip';

  // 1. Try pre-built archive via authenticated same-origin fetch and verify PK signature
  try {
    const res = await fetch(`/${filename}`, { credentials: 'include' });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const view = new Uint8Array(buf);
      if (view.length > 100 && view[0] === 0x50 && view[1] === 0x4b) {
        const blob = new Blob([buf], { type: 'application/zip' });
        triggerBlobDownload(blob, filename);
        return { sourceCount: 1 };
      }
    }
  } catch {
    // Fallback to client-side JSZip generation below
  }

  // 2. Fallback: assemble a guaranteed-valid ZIP archive directly in browser memory
  const zip = new JSZip();
  const entries = Object.entries(rawTextModules);

  await Promise.all(
    entries.map(async ([path, loader]) => {
      try {
        const content = (await loader()) as string;
        const cleanPath = path.startsWith('/') ? path.slice(1) : path;
        zip.file(cleanPath, content);
      } catch {
        // Ignore unreadable optional entry
      }
    })
  );

  // Include generated image asset if reachable
  try {
    const imgRes = await fetch('/src/assets/images/login_studio_hero_1796228900712.jpg', {
      credentials: 'include',
    });
    if (imgRes.ok) {
      const imgBuf = await imgRes.arrayBuffer();
      zip.file('src/assets/images/login_studio_hero_1796228900712.jpg', imgBuf);
    }
  } catch {
    // Optional binary asset
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  triggerBlobDownload(zipBlob, filename);
  return { sourceCount: entries.length };
}
