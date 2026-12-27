import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { BOOKING_STATUS, formatDay, formatTime, initials } from "@/lib/format";
import { C, Pill, s } from "./kit";

export function Avatar({ name, url, size = 56 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />;
  }
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" }}
      accessibilityElementsHidden
    >
      <Text style={{ color: C.brand, fontWeight: "800", fontSize: size * 0.36 }}>{initials(name) || "?"}</Text>
    </View>
  );
}

export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  if (rating == null) return <Text style={{ color: C.muted, fontSize: 12 }}>New mentor</Text>;
  return (
    <Text style={{ color: C.inkSoft, fontSize: 12 }} accessibilityLabel={`Rated ${rating} out of 5`}>
      <Text style={{ color: C.warn }}>★</Text> {rating.toFixed(1)}
      {count != null ? <Text style={{ color: C.muted }}> ({count})</Text> : null}
    </Text>
  );
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const st = BOOKING_STATUS[status] ?? { label: status, tone: "muted" as const };
  return <Pill text={(label ?? st.label).toUpperCase()} tone={st.tone} />;
}

/** Tap-to-rate 1-5. */
export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }} accessibilityRole="adjustable" accessibilityLabel={`Rating ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`}>
          <Text style={{ fontSize: 32, color: n <= value ? C.warn : C.line }}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Group ISO times by local day, for slot chips. */
export function groupByDay<T extends { starts_at: string }>(items: T[]): { day: string; key: string; items: T[] }[] {
  const out: { day: string; key: string; items: T[] }[] = [];
  for (const it of items) {
    const d = new Date(it.starts_at);
    const key = d.toDateString();
    let g = out.find((x) => x.key === key);
    if (!g) {
      g = { day: formatDay(d), key, items: [] };
      out.push(g);
    }
    g.items.push(it);
  }
  return out;
}

function nextDays(n: number): Date[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => new Date(base.getTime() + i * 86400000));
}

const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

/**
 * Pick a date (next 21 days) and a start time (on the hour or half hour) without a native picker.
 * Returns an ISO string in UTC built from the phone's local time.
 */
export function DateTimePicker({ value, onChange, label }: { value: string | null; onChange: (iso: string) => void; label?: string }) {
  const current = value ? new Date(value) : null;
  const [dayKey, setDayKey] = useState<string | null>(current ? current.toDateString() : null);
  const [openedAt] = useState(() => Date.now());
  const days = nextDays(21);
  const day = days.find((d) => d.toDateString() === dayKey) ?? null;
  const now = openedAt + 2 * 3600 * 1000;

  const times: Date[] = [];
  if (day) {
    for (const h of HOURS) {
      for (const m of [0, 30]) {
        const t = new Date(day);
        t.setHours(h, m, 0, 0);
        if (t.getTime() > now) times.push(t);
      }
    }
  }

  return (
    <View style={{ gap: 8 }}>
      {label && <Text style={s.label}>{label}</Text>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d) => {
          const on = d.toDateString() === dayKey;
          return (
            <Pressable
              key={d.toISOString()}
              onPress={() => setDayKey(d.toDateString())}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[s.chip, { alignItems: "center", minWidth: 58 }, on && { backgroundColor: C.brand, borderColor: C.brand }]}
            >
              <Text style={{ fontSize: 11, color: on ? C.white : C.muted }}>{formatDay(d).split(",")[0]}</Text>
              <Text style={{ fontSize: 15, fontWeight: "700", color: on ? C.white : C.ink }}>{d.getDate()}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {day && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {times.length === 0 && <Text style={{ color: C.muted }}>No times left on this day.</Text>}
          {times.map((t) => {
            const on = current?.getTime() === t.getTime();
            return (
              <Pressable
                key={t.toISOString()}
                onPress={() => onChange(t.toISOString())}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[s.chip, on && { backgroundColor: C.brand, borderColor: C.brand }]}
              >
                <Text style={{ fontSize: 13, color: on ? C.white : C.inkSoft }}>{formatTime(t)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Text style={{ color: C.muted, fontSize: 13, width: 92 }}>{label}</Text>
      <Text style={{ color: C.ink, fontSize: 14, flex: 1 }} selectable>{value}</Text>
    </View>
  );
}
