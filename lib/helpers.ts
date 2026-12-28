import { Alert, Platform } from 'react-native';

/** Cross-platform confirm dialog. Resolves true when the user confirms. */
export function confirmAction(title: string, message: string, confirmLabel = 'Delete'): Promise<boolean> {
  return new Promise((resolve) => {
    if (Platform.OS === 'web') {
      const ok = globalThis.confirm?.(`${title}\n\n${message}`) ?? false;
      resolve(ok);
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export function showError(message: string) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(message);
    return;
  }
  Alert.alert('Something went wrong', message, [{ text: 'OK' }]);
}

export function showSuccess(message: string) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(message);
    return;
  }
  Alert.alert('Done', message, [{ text: 'OK' }]);
}

/** Build the public share URL for a published project slug. */
export function shareUrlForSlug(slug: string): string {
  const base = (process.env.EXPO_PUBLIC_SITE_URL ?? '').replace(/\/$/, '');
  if (base) return `${base}/public/${slug}`;
  return `sanwariyastudio://public/${slug}`;
}
