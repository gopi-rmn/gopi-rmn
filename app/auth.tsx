import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '../store/useAppStore';
import { useTokens } from '../lib/theme';
import { signIn, signUp } from '../lib/auth';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const setSession = useAppStore((s) => s.setSession);
  const existingSession = useAppStore((s) => s.session);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSubmitting(true);
    const result = mode === 'signin' ? await signIn(email, password) : await signUp(name, email, password);
    setSubmitting(false);
    if (!result.ok || !result.session) {
      setError(result.error ?? 'Something went wrong. Try again.');
      return;
    }
    setSession(result.session);
    router.replace('/onboarding');
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 48, paddingHorizontal: 24, paddingBottom: 24 }}>
        <View className="items-center mb-8">
          <Text className="text-ink text-[26px] font-extrabold">
            Route<Text style={{ color: t.teal }}>Pilot</Text>
          </Text>
          <Text className="text-ink-muted text-[13.5px] mt-1.5 text-center">Route planning for independent drivers</Text>
        </View>

        {mode === 'signup' ? (
          <View className="mb-3">
            <Text className="text-ink-muted text-[12.5px] font-semibold mb-1.5">Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={t.inkFaint}
              className="h-12 rounded-xl border border-border bg-surface px-3.5 text-ink text-[15px]"
              accessibilityLabel="Name"
            />
          </View>
        ) : null}

        <View className="mb-3">
          <Text className="text-ink-muted text-[12.5px] font-semibold mb-1.5">Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={t.inkFaint}
            autoCapitalize="none"
            keyboardType="email-address"
            className="h-12 rounded-xl border border-border bg-surface px-3.5 text-ink text-[15px]"
            accessibilityLabel="Email"
          />
        </View>

        <View className="mb-1.5">
          <Text className="text-ink-muted text-[12.5px] font-semibold mb-1.5">Password</Text>
          <View className="flex-row items-center h-12 rounded-xl border border-border bg-surface px-3.5">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={t.inkFaint}
              secureTextEntry={!showPassword}
              className="flex-1 text-ink text-[15px]"
              accessibilityLabel="Password"
            />
            <Pressable onPress={() => setShowPassword((v) => !v)} accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
              <Icon name={showPassword ? 'x' : 'circle'} size={16} color={t.inkFaint} />
            </Pressable>
          </View>
        </View>

        {error ? <Text className="text-danger text-[12.5px] font-semibold mt-2">{error}</Text> : null}

        <View className="mt-5">
          <Button
            label={mode === 'signin' ? 'Sign in' : 'Create account'}
            fullWidth
            size="lg"
            loading={submitting}
            onPress={submit}
          />
        </View>

        <View className="mt-3">
          <Button label="Continue with Google" variant="secondary" fullWidth disabled disabledReason="Coming later" />
        </View>
        <View className="mt-2.5">
          <Button label="Continue with Apple" variant="secondary" fullWidth disabled disabledReason="Coming later" />
        </View>

        {existingSession ? (
          <Pressable className="mt-6 items-center" onPress={() => router.replace('/onboarding')}>
            <Text className="text-ink-muted text-[13px]">
              Continue offline as <Text className="font-semibold text-ink">{existingSession.email}</Text>
            </Text>
          </Pressable>
        ) : null}

        <View className="mt-8 items-center gap-3">
          {mode === 'signin' ? (
            <Link href="/forgot-password" className="text-teal text-[13.5px] font-semibold">
              Forgot password?
            </Link>
          ) : null}
          <Pressable onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            <Text className="text-[13.5px] text-ink-muted">
              {mode === 'signin' ? "New here? " : 'Have an account? '}
              <Text className="text-teal font-semibold">{mode === 'signin' ? 'Create account' : 'Sign in'}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
