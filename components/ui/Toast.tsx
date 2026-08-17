import { Pressable, Text, View } from 'react-native';
import { useTokens } from '../../lib/theme';

export function Toast({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
  const t = useTokens();
  return (
    <View
      style={{
        backgroundColor: t.ink,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      <Text style={{ color: t.bg, fontSize: 13.5, fontWeight: '600', flexShrink: 1 }}>{message}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8}>
          <Text style={{ color: t.teal === t.ink ? t.bg : '#5fd6c8', fontSize: 13.5, fontWeight: '800', marginLeft: 14 }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
