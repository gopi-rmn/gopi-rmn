import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTokens } from '../../lib/theme';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'destructive' | 'ghost';
type Size = 'lg' | 'md' | 'sm';

const heights: Record<Size, number> = { lg: 56, md: 44, sm: 36 };
const fontSizes: Record<Size, number> = { lg: 16, md: 14.5, sm: 13 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth,
  disabled,
  disabledReason,
  loading,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  fullWidth?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  loading?: boolean;
  accessibilityLabel?: string;
}) {
  const t = useTokens();
  const bg =
    variant === 'primary' ? t.teal : variant === 'destructive' ? t.danger : variant === 'secondary' ? t.surface : 'transparent';
  const fg = variant === 'primary' || variant === 'destructive' ? '#ffffff' : variant === 'secondary' ? t.ink : t.teal;
  const border = variant === 'secondary' ? t.border : 'transparent';

  return (
    <View style={{ width: fullWidth ? '100%' : undefined }}>
      <Pressable
        onPress={disabled ? undefined : onPress}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: !!disabled, busy: !!loading }}
        style={({ pressed }) => ({
          height: heights[size],
          minWidth: 44,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: variant === 'secondary' ? 1.5 : 0,
          borderColor: border,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 18,
          width: fullWidth ? '100%' : undefined,
        })}
      >
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon ? <Icon name={icon} size={size === 'sm' ? 15 : 18} color={fg} /> : null}
            <Text style={{ color: fg, fontWeight: '700', fontSize: fontSizes[size] }}>{label}</Text>
          </>
        )}
      </Pressable>
      {disabled && disabledReason ? (
        <Text style={{ color: t.inkFaint, fontSize: 12, marginTop: 6, textAlign: 'center' }}>{disabledReason}</Text>
      ) : null}
    </View>
  );
}

export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  size = 44,
  tone = 'default',
}: {
  name: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: number;
  tone?: 'default' | 'tinted';
}) {
  const t = useTokens();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone === 'tinted' ? t.tealTint : t.surface2,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={name} size={size <= 32 ? 14 : 17} color={tone === 'tinted' ? t.teal : t.ink} />
    </Pressable>
  );
}
