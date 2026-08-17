import { Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Button } from './Button';
import { useTokens } from '../../lib/theme';

export function EmptyState({
  icon,
  title,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const t = useTokens();
  return (
    <View className="items-center py-10 px-6">
      <View className="w-14 h-14 rounded-full bg-surface-2 items-center justify-center mb-3">
        <Icon name={icon} size={24} color={t.inkFaint} />
      </View>
      <Text className="text-ink-muted text-[14px] text-center mb-4">{title}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

/** Anything not actually implemented: disabled, never hidden, never faked. */
export function ComingLater({ label }: { label: string }) {
  const t = useTokens();
  return (
    <View className="flex-row items-center justify-between bg-surface-2 rounded-xl px-3.5 py-3 opacity-70">
      <Text className="text-ink-muted text-[13.5px] font-semibold">{label}</Text>
      <Text className="text-ink-faint text-[11px] font-bold uppercase tracking-wide">Coming later</Text>
    </View>
  );
}
