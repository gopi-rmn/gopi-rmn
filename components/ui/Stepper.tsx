import { Pressable, Text, View } from 'react-native';

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  accessibilityLabel = 'Count',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  accessibilityLabel?: string;
}) {
  return (
    <View className="flex-row items-center border-[1.5px] border-border rounded-xl overflow-hidden">
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${accessibilityLabel}`}
        className="w-11 h-11 items-center justify-center bg-surface-2"
      >
        <Text className="text-ink text-lg font-bold">−</Text>
      </Pressable>
      <View className="w-9 items-center justify-center">
        <Text className="text-ink text-[14px] font-bold">{value}</Text>
      </View>
      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        accessibilityRole="button"
        accessibilityLabel={`Increase ${accessibilityLabel}`}
        className="w-11 h-11 items-center justify-center bg-surface-2"
      >
        <Text className="text-ink text-lg font-bold">+</Text>
      </Pressable>
    </View>
  );
}
