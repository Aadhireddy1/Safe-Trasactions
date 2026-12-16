import { Platform } from 'react-native';

export function getDefaultApiBaseUrl(): string {
  if (Platform.OS === 'android') {
    // Android Emulator routes host loopback through 10.0.2.2; physical devices can override in the UI header.
    return 'http://10.0.2.2:4000/api';
  }
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://127.0.0.1:4000/api';
    }
  }
  return 'http://127.0.0.1:4000/api';
}
