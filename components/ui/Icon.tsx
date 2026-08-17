import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'back'
  | 'plus'
  | 'home'
  | 'route'
  | 'history'
  | 'settings'
  | 'sync'
  | 'check'
  | 'x'
  | 'circle'
  | 'arrow-right'
  | 'pin'
  | 'navigate'
  | 'more'
  | 'edit'
  | 'close'
  | 'phone'
  | 'message'
  | 'star'
  | 'camera'
  | 'share'
  | 'warning'
  | 'chevron-right'
  | 'recenter'
  | 'cloud'
  | 'bolt'
  | 'search';

const paths: Record<IconName, string[]> = {
  back: ['M15 18l-6-6 6-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  home: ['M3 11l9-7 9 7', 'M5 10v9h14v-9'],
  route: ['M12 5v14', 'M5 12h14'],
  history: ['M4 19V7l6-3 6 3 4-2v14l-4 2-6-3-6 3z'],
  settings: [
    'M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
    'M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.9 2.9l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.6V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.9-2.9l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.6-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.6-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.9-2.9l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.6V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.9 2.9l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.6 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.6 1z',
  ],
  sync: ['M4 4v6h6', 'M20 20v-6h-6', 'M5.6 9A8 8 0 0119 8.5', 'M18.4 15A8 8 0 015 15.5'],
  check: ['M20 6L9 17l-5-5'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  circle: [],
  'arrow-right': ['M5 12h14', 'M13 6l6 6-6 6'],
  pin: ['M12 21s7-7.2 7-12a7 7 0 10-14 0c0 4.8 7 12 7 12z', 'M12 12a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8z'],
  navigate: ['M3 11l18-8-8 18-2-8-8-2z'],
  more: [],
  edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  phone: ['M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.3 1.8.6 2.7a2 2 0 01-.4 2.1L8 9.9a16 16 0 006 6l1.5-1.3a2 2 0 012.1-.4c.9.3 1.8.5 2.7.6a2 2 0 011.7 2.1z'],
  message: ['M21 11.5a8.4 8.4 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.4 8.4 0 01-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.4 8.4 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z'],
  star: ['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z'],
  camera: [
    'M4 8a2 2 0 012-2h1.2a1 1 0 00.9-.5l.8-1.5a1 1 0 01.9-.5h4.4a1 1 0 01.9.5l.8 1.5a1 1 0 00.9.5H18a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2V8z',
    'M12 17a4 4 0 100-8 4 4 0 000 8z',
  ],
  share: ['M18 5a3 3 0 100 6 3 3 0 000-6z', 'M6 12a3 3 0 100 6 3 3 0 000-6z', 'M18 19a3 3 0 100 6 3 3 0 000-6z', 'M8.6 10.5l6.8-3.9', 'M8.6 13.5l6.8 3.9'],
  warning: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L2.7 18a2 2 0 001.8 3h15a2 2 0 001.8-3L13.7 3.9a2 2 0 00-3.4 0z'],
  'chevron-right': ['M9 18l6-6-6-6'],
  recenter: ['M12 2v3', 'M12 19v3', 'M2 12h3', 'M19 12h3'],
  cloud: ['M6.5 19a4.5 4.5 0 01-.4-9 5.5 5.5 0 0110.7-1.8A4.5 4.5 0 0117 19H6.5z'],
  bolt: ['M13 2L4 14h6l-1 8 9-12h-6l1-8z'],
  search: ['M11 19a8 8 0 100-16 8 8 0 000 16z', 'M21 21l-4.3-4.3'],
};

export function Icon({
  name,
  size = 20,
  color = '#0e1c20',
  strokeWidth = 2.2,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
}) {
  const c = color as string | undefined;
  if (name === 'circle') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={8} stroke={c} strokeWidth={strokeWidth} fill="none" />
      </Svg>
    );
  }
  if (name === 'more') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={5} cy={12} r={1.8} fill={c} />
        <Circle cx={12} cy={12} r={1.8} fill={c} />
        <Circle cx={19} cy={12} r={1.8} fill={c} />
      </Svg>
    );
  }
  const isFilled = name === 'pin' || name === 'navigate' || name === 'star' || name === 'camera';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {paths[name].map((d, i) => (
        <Path
          key={i}
          d={d}
          stroke={isFilled ? 'none' : c}
          fill={isFilled ? c : 'none'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
