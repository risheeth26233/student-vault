import { createContext, useContext, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

export const light = { background: '#F4F7F2', surface: '#FFFFFF', ink: '#18392F', muted: '#486257', border: '#D1E1D6', accent: '#17624E', onAccent: '#FFFFFF', wash: '#E0EFE5', error: '#A12534' };
export const dark: typeof light = { background: '#111D18', surface: '#1B2C24', ink: '#ECF5ED', muted: '#B6CBBE', border: '#3A5548', accent: '#A3E4BF', onAccent: '#163729', wash: '#254234', error: '#FFB5BB' };
export const Theme = createContext(light);
export const useTheme = () => useContext(Theme);

export function Heading({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Text accessibilityRole="header" style={[styles.heading, { color: c.ink }]}>{children}</Text>;
}

export function Copy({ children, muted = false, error = false }: { children: ReactNode; muted?: boolean; error?: boolean }) {
  const c = useTheme();
  return <Text accessibilityLiveRegion={error ? 'polite' : 'none'} style={[styles.copy, { color: error ? c.error : muted ? c.muted : c.ink }]}>{children}</Text>;
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const c = useTheme();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
    {title && <Text accessibilityRole="header" style={[styles.title, { color: c.ink }]}>{title}</Text>}{children}
  </View>;
}

export function Action({ title, onPress, disabled, secondary }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [styles.button, { backgroundColor: secondary ? c.wash : c.accent, opacity: disabled ? 0.55 : pressed ? 0.8 : 1 }]}>
    <Text style={[styles.buttonText, { color: secondary ? c.ink : c.onAccent }]}>{title}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useTheme();
  return <View style={{ gap: 4 }}><Copy>{label}</Copy><TextInput {...props} accessibilityLabel={label} placeholderTextColor={c.muted} style={[styles.field, { color: c.ink, borderColor: c.border, backgroundColor: c.background }]} /></View>;
}

export function Busy() {
  const c = useTheme();
  return <ActivityIndicator accessibilityLabel="Loading" color={c.accent} />;
}

export const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
const styles = StyleSheet.create({
  heading: { fontWeight: '800', fontSize: 35, letterSpacing: -1.2 },
  title: { fontWeight: '700', fontSize: 19 },
  copy: { fontSize: 16, lineHeight: 23 },
  card: { borderWidth: 1, padding: 17, borderRadius: 20, gap: 9 },
  button: { paddingHorizontal: 15, paddingVertical: 11, minHeight: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 13 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  field: { borderRadius: 11, borderWidth: 1, fontSize: 16, minHeight: 47, padding: 10 },
});
