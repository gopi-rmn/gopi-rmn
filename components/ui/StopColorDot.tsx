import { Text, View } from 'react-native';
import { STOP_COLOURS } from '../../lib/types';

/** Colour is never the only cue — always render alongside the name. */
export function StopColorDot({ hex, size = 11 }: { hex?: string; size?: number }) {
  const match = STOP_COLOURS.find((c) => c.hex.toLowerCase() === hex?.toLowerCase());
  return (
    <View className="flex-row items-center gap-1.5">
      <View
        style={{
          width: size,
          height: size,
          borderRadius: 999,
          backgroundColor: match?.hex ?? '#9aa5a8',
        }}
      />
      <Text className="text-ink text-[12.5px] font-semibold">{match?.name ?? 'None'}</Text>
    </View>
  );
}
