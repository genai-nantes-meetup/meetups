import { getImage } from 'astro:assets';

const images = import.meta.glob<ImageMetadata>(
  '/public/{covers,community/partners,community/team,community/speakers,community/initiatives}/*.webp',
  { import: 'default' },
);

/** Keep the original URL as a fallback for external artwork and new content. */
export async function imageSources(src: string | undefined, widths: number[]) {
  if (!src) return undefined;
  const load = images['/public' + src];
  if (!load) return undefined;
  const image = await getImage({ src: await load(), widths, format: 'webp' });
  return image.srcSet.attribute;
}
