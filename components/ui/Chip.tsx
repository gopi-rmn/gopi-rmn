import { Text, View } from 'react-native';

type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-2',
  info: 'bg-info-tint',
  warning: 'bg-amber-tint',
  success: 'bg-success-tint',
  danger: 'bg-danger-tint',
};
const toneText: Record<Tone, string> = {
  neutral: 'text-ink-muted',
  info: 'text-info',
  warning: 'text-amber',
  success: 'text-success',
  danger: 'text-danger',
};

export function Chip({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View className={`h-[26px] px-2.5 rounded-full items-center justify-center ${toneClasses[tone]}`}>
      <Text className={`text-[12px] font-semibold ${toneText[tone]}`}>{label}</Text>
    </View>
  );
}

const statusTone: Record<string, Tone> = {
  pending: 'neutral',
  arrived: 'warning',
  delivered: 'success',
  failed: 'danger',
  skipped: 'neutral',
};
const statusLabel: Record<string, string> = {
  pending: '○ Pending',
  arrived: '◐ Arrived',
  delivered: '✓ Delivered',
  failed: '✕ Failed',
  skipped: '↷ Skipped',
};

export function StatusPill({ status }: { status: 'pending' | 'arrived' | 'delivered' | 'failed' | 'skipped' }) {
  return <Chip label={statusLabel[status]!} tone={statusTone[status]} />;
}
