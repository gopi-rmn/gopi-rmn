import { useColorScheme } from 'nativewind';

// Raw hex mirrors of global.css's CSS variables, for contexts that can't
// take a Tailwind className (react-native-svg, react-native-maps, icons).
// Keep these in sync with global.css by hand — there are only two palettes.

const light = {
  bg: '#f4f7f7',
  surface: '#ffffff',
  surface2: '#eaf0f0',
  surface3: '#dfe8e8',
  ink: '#0e1c20',
  inkMuted: '#57696d',
  inkFaint: '#8a999c',
  border: '#dbe4e4',
  teal: '#0b6d64',
  tealDeep: '#084f49',
  tealTint: '#e3f1ee',
  amber: '#b8740f',
  amberTint: '#faf0dd',
  navy: '#102a3d',
  navyTint: '#e7edf1',
  success: '#1a7a52',
  successTint: '#e4f3ea',
  danger: '#c23b2e',
  dangerTint: '#fbe9e6',
  info: '#2f6fed',
  infoTint: '#e8f0fe',
};

const dark: typeof light = {
  bg: '#07100f',
  surface: '#0e1a1b',
  surface2: '#132424',
  surface3: '#1a2f2f',
  ink: '#eaf3f2',
  inkMuted: '#9db2b1',
  inkFaint: '#6d8382',
  border: '#20393a',
  teal: '#3fc2b0',
  tealDeep: '#2a9a8b',
  tealTint: '#123230',
  amber: '#e3a94a',
  amberTint: '#2e2415',
  navy: '#7fa6c2',
  navyTint: '#152531',
  success: '#3fcf92',
  successTint: '#123027',
  danger: '#ff8171',
  dangerTint: '#2e1613',
  info: '#7aa6ff',
  infoTint: '#101d33',
};

export function useTokens() {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? dark : light;
}

export const STOP_STATUS_META: Record<
  'pending' | 'arrived' | 'delivered' | 'failed' | 'skipped',
  { label: string; icon: 'circle' | 'pin' | 'check' | 'x' | 'arrow-right' }
> = {
  pending: { label: 'Pending', icon: 'circle' },
  arrived: { label: 'Arrived', icon: 'pin' },
  delivered: { label: 'Delivered', icon: 'check' },
  failed: { label: 'Failed', icon: 'x' },
  skipped: { label: 'Skipped', icon: 'arrow-right' },
};
