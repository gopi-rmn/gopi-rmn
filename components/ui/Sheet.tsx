import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTokens } from '../../lib/theme';

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close"
        style={{ flex: 1, backgroundColor: 'rgba(8,20,20,0.4)', justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: t.surface,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            paddingBottom: insets.bottom + 16,
            maxHeight: '88%',
          }}
        >
          <View style={{ width: 36, height: 4, borderRadius: 999, backgroundColor: t.border, alignSelf: 'center', marginTop: 10, marginBottom: 6 }} />
          {title ? (
            <Text style={{ color: t.ink, fontSize: 15.5, fontWeight: '700', paddingHorizontal: 18, paddingTop: 4, paddingBottom: 10 }}>
              {title}
            </Text>
          ) : null}
          <View style={{ paddingHorizontal: 18 }}>{children}</View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
