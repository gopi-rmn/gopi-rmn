import { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { useTokens } from '../../lib/theme';
import type { Stop } from '../../lib/types';

// react-native-maps has no web renderer, so the web build falls back to a
// stylized, honestly-labelled overview instead of a blank crash — native
// builds (the real target platform) use RouteMap.native.tsx with live tiles.
export function RouteMap({ stops, activeStopId, height = 220 }: { stops: Stop[]; activeStopId?: string; height?: number }) {
  const t = useTokens();
  const w = 340;

  const projected = useMemo(() => {
    if (stops.length === 0) return [];
    const lats = stops.map((s) => s.coord.lat);
    const lngs = stops.map((s) => s.coord.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const padX = w * 0.12;
    const padY = height * 0.12;
    return stops.map((s) => {
      const x = maxLng === minLng ? w / 2 : padX + ((s.coord.lng - minLng) / (maxLng - minLng)) * (w - padX * 2);
      const y = maxLat === minLat ? height / 2 : height - padY - ((s.coord.lat - minLat) / (maxLat - minLat)) * (height - padY * 2);
      return { ...s, x, y };
    });
  }, [stops, height]);

  const pathD = projected.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: t.border, backgroundColor: t.navyTint }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="xMidYMid meet">
        <Path d={pathD} stroke={t.teal} strokeWidth={2.5} strokeDasharray="1 7" strokeLinecap="round" fill="none" />
        {projected.map((p) => {
          const isActive = p.id === activeStopId;
          const isDone = p.status === 'delivered' || p.status === 'failed';
          const fill = isActive ? t.amber : isDone ? t.inkFaint : p.customColor || t.teal;
          return (
            <Circle key={p.id} cx={p.x} cy={p.y} r={isActive ? 11 : 8} fill={fill} stroke="#fff" strokeWidth={isActive ? 2.5 : 1.5} />
          );
        })}
        {projected.map((p) => (
          <SvgText key={`${p.id}-n`} x={p.x} y={p.y + 3} fontSize={p.id === activeStopId ? 9 : 8} fontWeight="700" fill="#fff" textAnchor="middle">
            {p.seq}
          </SvgText>
        ))}
      </Svg>
      <View style={{ position: 'absolute', bottom: 8, right: 10 }}>
        <Text style={{ fontSize: 10.5, color: t.inkFaint, backgroundColor: t.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
          Preview map · live tiles on device
        </Text>
      </View>
    </View>
  );
}
