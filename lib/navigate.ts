import { Alert, Linking, Platform } from 'react-native';
import type { Coord } from './types';

export async function openNavigation(coord: Coord, provider: 'google' | 'apple' = 'google') {
  const google = `https://www.google.com/maps/dir/?api=1&destination=${coord.lat},${coord.lng}&travelmode=driving`;
  const apple = `http://maps.apple.com/?daddr=${coord.lat},${coord.lng}&dirflg=d`;
  const url = provider === 'apple' && Platform.OS === 'ios' ? apple : google;

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return;
  }
  Alert.alert('Couldn’t open maps', 'Open in browser instead?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Open in browser', onPress: () => Linking.openURL(google) },
  ]);
}
