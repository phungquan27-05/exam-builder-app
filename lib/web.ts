import { openBrowserAsync } from 'expo-web-browser';
import { SITE_URL, STUDENT_ORIGIN } from './config';

export const roomLink = (code: string) => `${STUDENT_ORIGIN}/p/${encodeURIComponent(code)}`;

export async function openSite(path: `/${string}`) {
  await openBrowserAsync(SITE_URL + path);
}
