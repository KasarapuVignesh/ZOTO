import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const C = {
  ink: "#3a1530",
  inkSoft: "#4a2a40",
  muted: "#6e5a66",
  line: "#e8ded8",
  canvas: "#f6efe9",
  white: "#ffffff",
  brand: "#8e1b55",
  brandSoft: "#fbeff4",
  accent: "#8a5f1a",
  warn: "#e8a317",
  danger: "#d93f4c",
};

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 16 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}
export function H2({ children }: { children: React.ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={s.eyebrow}>{children}</Text>;
}
export function P({ children, muted = true, style }: { children: React.ReactNode; muted?: boolean; style?: object }) {
  return <Text style={[s.p, { color: muted ? C.muted : C.inkSoft }, style]}>{children}</Text>;
}

export function Card({ children, style, dark = false }: { children: React.ReactNode; style?: ViewStyle; dark?: boolean }) {
  return <View style={[s.card, dark && { backgroundColor: C.ink, borderColor: C.ink }, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  loading?: boolean;
}) {
  const bg = variant === "primary" ? C.brand : C.white;
  const fg = variant === "primary" ? C.white : variant === "danger" ? C.danger : C.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant !== "primary" && { borderWidth: 1, borderColor: C.line },
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.buttonText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#a8949f" {...props} style={[s.input, props.multiline && { minHeight: 110, textAlignVertical: "top" }]} />
    </View>
  );
}

/** Horizontal chip picker: used instead of native dropdowns for a consistent look. */
export function Chips({
  label,
  options,
  value,
  onChange,
  multi = false,
}: {
  label?: string;
  options: { value: string; label: string }[];
  value: string | string[];
  onChange: (v: string) => void;
  multi?: boolean;
}) {
  const isOn = (v: string) => (multi ? (value as string[]).includes(v) : value === v);
  return (
    <View style={{ gap: 8 }}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole={multi ? "checkbox" : "radio"}
            accessibilityState={{ checked: isOn(o.value) }}
            onPress={() => onChange(o.value)}
            style={[s.chip, isOn(o.value) && { backgroundColor: C.brand, borderColor: C.brand }]}
          >
            <Text style={{ fontSize: 13, color: isOn(o.value) ? C.white : C.inkSoft }}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Check({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      <Text style={{ color: C.accent, fontWeight: "700" }}>✓</Text>
      <Text style={[s.p, { flex: 1, color: C.inkSoft }]}>{children}</Text>
    </View>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return <Text accessibilityRole="alert" style={s.error}>{error}</Text>;
}

export function Loading() {
  return <ActivityIndicator style={{ marginTop: 40 }} color={C.brand} />;
}

export function Pill({ text, tone = "brand" }: { text: string; tone?: "brand" | "warn" | "good" | "muted" }) {
  const map = {
    brand: [C.brandSoft, "#731444"],
    warn: ["#fbf0d9", "#7a5200"],
    good: ["#e3f8f2", "#0b7a62"],
    muted: ["#f1eae6", C.muted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ alignSelf: "flex-start", backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: fg }}>{text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  h1: { fontSize: 30, lineHeight: 36, fontWeight: "700", color: C.ink, letterSpacing: -0.5 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: "700", color: C.ink },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.6, color: C.brand, textTransform: "uppercase" },
  p: { fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 18, gap: 10 },
  button: { borderRadius: 999, paddingVertical: 14, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", minHeight: 48 },
  buttonText: { fontSize: 15, fontWeight: "600" },
  label: { fontSize: 13, fontWeight: "600", color: C.ink },
  input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.white, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  error: { backgroundColor: "#fbe7e9", color: C.danger, borderRadius: 10, padding: 12, fontSize: 14 },
});

/** Yes/no confirmation that also works in the browser build. */
export function confirmAsync(title: string, message: string, ok = "Yes"): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "No", style: "cancel", onPress: () => resolve(false) },
      { text: ok, style: "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );
}

export function notify(title: string, message?: string) {
  if (Platform.OS === "web") globalThis.alert?.(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}
