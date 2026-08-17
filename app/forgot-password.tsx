import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTokens } from '../lib/theme';
import { requestPasswordReset } from '../lib/auth';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/Button';

export default function ForgotPassword() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError(null);
    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Something went wrong.');
      return;
    }
    setSent(true);
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
      <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />

      <Text className="text-ink text-[22px] font-bold mt-6">Reset your password</Text>

      {sent ? (
        <View className="mt-6 bg-teal-tint rounded-2xl p-5">
          <Text className="text-teal-deep text-[14px] font-semibold">Check your email</Text>
          <Text className="text-ink-muted text-[13px] mt-1.5">
            If an account exists for {email}, we've sent a link to reset your password.
          </Text>
        </View>
      ) : (
        <>
          <Text className="text-ink-muted text-[13.5px] mt-2 mb-5">
            Enter the email on your account and we'll send a reset link.
          </Text>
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
          {error ? <Text className="text-danger text-[12.5px] font-semibold mt-2">{error}</Text> : null}
          <View className="mt-5">
            <Button label="Send reset link" fullWidth loading={submitting} onPress={submit} />
          </View>
        </>
      )}
    </View>
  );
}
