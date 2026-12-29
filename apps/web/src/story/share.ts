import { asset } from '../services/hosting.ts';

export const FILE_NAME = 'duangjai-story.png';
export const storyFile = (blob: Blob) => new File([blob], FILE_NAME, { type: 'image/png' });

/** Only the picture and a title. With a link or text attached, some phones drop apps that take pictures alone from the list. */
const payload = (file: File): ShareData => ({ files: [file], title: 'ไพ่ของฉันจาก DUANGJAI' });

/** Desktop browsers may also accept files, but their share sheet has no Instagram, so they get the download instead. */
export function canShareStory(file: File): boolean {
  try { return matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function' && !!navigator.canShare?.(payload(file)); } catch { return false; }
}

/** Must run directly inside a tap, with the file already made: browsers refuse a share sheet that opens late. */
export async function shareStory(file: File): Promise<'handed-over' | 'cancelled' | 'failed'> {
  try { await navigator.share(payload(file)); return 'handed-over'; } catch (e) { return (e as Error).name === 'AbortError' ? 'cancelled' : 'failed'; }
}

export function downloadStory(url: string) {
  const a = document.createElement('a');
  a.href = url; a.download = FILE_NAME;
  document.body.append(a); a.click(); a.remove();
}

/** The site's address as people would type it. */
export const siteAddress = () => (location.host + import.meta.env.BASE_URL).replace(/\/$/, '');
/** Where the code in the picture leads: straight to choosing a reading. It is the same for everyone and says nothing about this one. */
export const drawLink = () => `${location.origin}${asset('reading')}`;
