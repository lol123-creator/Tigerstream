import { renderHomeOg } from '@/lib/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'TigerStream — movies, TV, anime and live sports';
export const revalidate = 3600;

export default async function OpengraphImage() {
  return renderHomeOg();
}
