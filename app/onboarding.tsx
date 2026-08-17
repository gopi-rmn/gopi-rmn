import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { useAppStore } from '../store/useAppStore';
import { useTokens } from '../lib/theme';
import { Button } from '../components/ui/Button';

const STEPS = ['You', 'Vehicle', 'Home base'] as const;

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const session = useAppStore((s) => s.session);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(session?.name ?? '');
  const [vehicle, setVehicle] = useState('');
  const [homeLabel, setHomeLabel] = useState('');
  const [homeCoord, setHomeCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  async function useCurrentLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location unavailable', 'Enable location access in system settings, or type your home base address.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setHomeCoord({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      const [place] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      if (place) {
        setHomeLabel([place.streetNumber, place.street, place.city].filter(Boolean).join(' '));
      }
    } catch {
      Alert.alert("Couldn't get your location", 'You can still type your home base address.');
    } finally {
      setLocating(false);
    }
  }

  function finish() {
    completeOnboarding({
      name: name.trim() || session?.name || 'Driver',
      vehicle: vehicle.trim(),
      homeBase: homeLabel.trim() ? { label: homeLabel.trim(), coord: homeCoord ?? { lat: 0, lng: 0 } } : undefined,
    });
    router.replace('/(tabs)');
  }

  const canNext = step === 0 ? name.trim().length > 0 : step === 1 ? vehicle.trim().length > 0 : true;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 24, paddingHorizontal: 24 }}>
      <View className="flex-row justify-center gap-2 mb-8">
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={{
              width: i === step ? 22 : 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: i <= step ? t.teal : t.surface3,
            }}
          />
        ))}
      </View>

      {step === 0 ? (
        <View>
          <Text className="text-ink text-[22px] font-bold mb-1.5">What should we call you?</Text>
          <Text className="text-ink-muted text-[13.5px] mb-5">This shows up on your dashboard and route summaries.</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={t.inkFaint}
            className="h-12 rounded-xl border border-border bg-surface px-3.5 text-ink text-[15px]"
            accessibilityLabel="Display name"
            autoFocus
          />
        </View>
      ) : null}

      {step === 1 ? (
        <View>
          <Text className="text-ink text-[22px] font-bold mb-1.5">What do you drive?</Text>
          <Text className="text-ink-muted text-[13.5px] mb-5">A quick description is enough — e.g. "Ford Transit Connect".</Text>
          <TextInput
            value={vehicle}
            onChangeText={setVehicle}
            placeholder="Ford Transit Connect"
            placeholderTextColor={t.inkFaint}
            className="h-12 rounded-xl border border-border bg-surface px-3.5 text-ink text-[15px]"
            accessibilityLabel="Vehicle description"
            autoFocus
          />
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <Text className="text-ink text-[22px] font-bold mb-1.5">Where do you start your day?</Text>
          <Text className="text-ink-muted text-[13.5px] mb-5">Used as the default start and finish point for new routes.</Text>
          <TextInput
            value={homeLabel}
            onChangeText={setHomeLabel}
            placeholder="21 Elm St, Ottawa ON"
            placeholderTextColor={t.inkFaint}
            className="h-12 rounded-xl border border-border bg-surface px-3.5 text-ink text-[15px] mb-3"
            accessibilityLabel="Home base address"
          />
          <Button label="Use my current location" variant="secondary" fullWidth loading={locating} onPress={useCurrentLocation} icon="pin" />
        </View>
      ) : null}

      <View className="flex-1" />

      <View className="flex-row gap-3 mb-6">
        {step > 0 ? <Button label="Back" variant="secondary" onPress={() => setStep((s) => s - 1)} /> : null}
        {step < STEPS.length - 1 ? (
          <View className="flex-1">
            <Button label="Continue" fullWidth disabled={!canNext} onPress={() => setStep((s) => s + 1)} />
          </View>
        ) : (
          <View className="flex-1 flex-row gap-3">
            <Button label="Skip" variant="ghost" onPress={finish} />
            <View className="flex-1">
              <Button label="Finish" fullWidth onPress={finish} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
