import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { APP_URL } from '@/lib/ringbuilder/constants';

export const runtime = 'nodejs';

/**
 * QR for a jeweler's public link — printed on a counter card, added to a
 * shop window. Only ever encodes a URL on this origin, so it cannot be used
 * to mint QR codes pointing anywhere else.
 */
export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get('url') ?? '';

  let target: URL;
  try {
    target = new URL(requested, APP_URL);
  } catch {
    return NextResponse.json({ error: 'Invalid url' }, { status: 400 });
  }

  if (target.origin !== new URL(APP_URL).origin) {
    return NextResponse.json({ error: 'Only links on this site can be encoded.' }, { status: 400 });
  }

  const png = await QRCode.toBuffer(target.toString(), {
    type: 'png',
    width: 600,
    margin: 1,
    color: { dark: '#1A1A1CFF', light: '#FFFFFFFF' },
  });

  return new NextResponse(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
