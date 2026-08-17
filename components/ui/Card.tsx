import { View, type ViewProps } from 'react-native';

export function Card({ children, accent, selected, className = '', ...rest }: ViewProps & {
  accent?: 'teal' | 'navy' | 'amber' | 'danger';
  selected?: boolean;
  className?: string;
}) {
  const accentColor = {
    teal: 'border-l-teal',
    navy: 'border-l-navy',
    amber: 'border-l-amber',
    danger: 'border-l-danger',
  }[accent ?? 'teal'];

  return (
    <View
      className={`bg-surface rounded-card border border-border p-4 ${accent ? `border-l-[3px] ${accentColor}` : ''} ${
        selected ? 'border-2 border-teal bg-teal-tint' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </View>
  );
}
