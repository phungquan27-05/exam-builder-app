import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';
import { getAuthProviders, loginWithGoogleToken } from './api';
import type { AppRole } from './role';

const iosClientId = Constants.expoConfig?.extra?.googleIosClientId as string | undefined;

// Expo Go has no Nitro module. Load the Google SDK only on a native build.
export const supportsGoogleSignIn = (Platform.OS === 'android' || (Platform.OS === 'ios' && Boolean(iosClientId))) &&
  TurboModuleRegistry.get('NitroModules') !== null;

export async function signInWithGoogle(role: AppRole, signal: AbortSignal): Promise<boolean> {
  if (!supportsGoogleSignIn) return false;

  const { googleClientId } = await getAuthProviders(signal);
  if (!googleClientId?.trim()) throw new Error('Dịch vụ chưa bật đăng nhập bằng Google.');
  if (signal.aborted) return false;

  const google = await import('react-native-nitro-google-signin');
  const { GoogleOneTapSignIn, isErrorWithCode, statusCodes } = google;
  let idToken: string;
  try {
    GoogleOneTapSignIn.configure({ webClientId: googleClientId.trim(), iosClientId, offlineAccess: false });
    await GoogleOneTapSignIn.checkPlayServices();
    if (signal.aborted) return false;

    const result = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (result.type === 'cancelled' || signal.aborted) return false;
    if (result.type !== 'success' || !result.data?.idToken) {
      throw new Error('Google chưa xác nhận tài khoản.');
    }
    idToken = result.data.idToken;
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return false;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Thiết bị cần dịch vụ Google Play để đăng nhập bằng Google.');
      }
      if (error.code === statusCodes.DEVELOPER_ERROR) {
        throw new Error('Bản cài này chưa được đăng ký đăng nhập Google. Hãy dùng bản cài đã cấu hình.');
      }
    }
    throw new Error('Google chưa hoàn tất đăng nhập. Hãy thử lại.');
  }

  await loginWithGoogleToken(idToken, role, signal);
  return !signal.aborted;
}

export async function clearGoogleSignIn(): Promise<void> {
  if (!supportsGoogleSignIn) return;
  const { GoogleOneTapSignIn } = await import('react-native-nitro-google-signin');
  await GoogleOneTapSignIn.signOut();
}
