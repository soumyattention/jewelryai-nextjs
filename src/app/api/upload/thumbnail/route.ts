import { NextResponse } from 'next/server';
import { FORM_STEP_IDS, masterOptions, type FormStepId } from '@/lib/ringbuilder/config/form-schema';
import { ACCEPTED_UPLOAD_TYPES, MAX_THUMBNAIL_BYTES, storeLogo, storeThumbnail } from '@/lib/ringbuilder/storage';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** Fair-use ceiling on stored images per jeweler. */
const MAX_ASSETS_PER_JEWELER = 200;

/**
 * The browser posts the file here rather than straight to storage: this is
 * where type, size, ownership and the option id are all checked, and where the
 * image is converted to webp before anything is stored.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  const { data: jeweler } = await supabase
    .from('jewelers')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!jeweler) return NextResponse.json({ error: 'No business on this account.' }, { status: 403 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Malformed upload.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file received.' }, { status: 400 });
  }
  if (file.size > MAX_THUMBNAIL_BYTES) {
    return NextResponse.json({ error: 'Images must be under 2MB.' }, { status: 413 });
  }
  if (!ACCEPTED_UPLOAD_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 415 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Logos take a different shape and are not option assets.
  if (form.get('kind') === 'logo') {
    try {
      const url = await storeLogo({ jewelerId: jeweler.id, buffer });
      return NextResponse.json({ url });
    } catch (error) {
      console.error('[upload] logo failed', error);
      return NextResponse.json({ error: 'That image could not be processed.' }, { status: 422 });
    }
  }

  const stepId = String(form.get('stepId') ?? '');
  const optionId = String(form.get('optionId') ?? '');

  if (!FORM_STEP_IDS.includes(stepId as FormStepId)) {
    return NextResponse.json({ error: 'Unknown step.' }, { status: 400 });
  }
  if (!masterOptions(stepId as FormStepId).some((option) => option.id === optionId)) {
    return NextResponse.json({ error: 'Unknown option.' }, { status: 400 });
  }

  const { count } = await supabase.from('option_assets').select('id', { count: 'exact', head: true });
  const { data: existing } = await supabase
    .from('option_assets')
    .select('id')
    .eq('step_id', stepId)
    .eq('option_id', optionId)
    .maybeSingle();

  if (!existing && (count ?? 0) >= MAX_ASSETS_PER_JEWELER) {
    return NextResponse.json(
      { error: `You have reached ${MAX_ASSETS_PER_JEWELER} uploaded images. Replace one instead.` },
      { status: 429 }
    );
  }

  let url: string;
  try {
    url = await storeThumbnail({ jewelerId: jeweler.id, stepId, optionId, buffer });
  } catch (error) {
    console.error('[upload] thumbnail failed', error);
    return NextResponse.json({ error: 'That image could not be processed.' }, { status: 422 });
  }

  // RLS scopes the write; jeweler_id is set explicitly so the check passes.
  const { error } = await supabase.from('option_assets').upsert(
    { jeweler_id: jeweler.id, step_id: stepId, option_id: optionId, image_url: url },
    { onConflict: 'jeweler_id,step_id,option_id' }
  );

  if (error) {
    console.error('[upload] asset row failed', error);
    return NextResponse.json({ error: 'Could not save that image.' }, { status: 500 });
  }

  return NextResponse.json({ url });
}
