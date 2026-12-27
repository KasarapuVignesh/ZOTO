import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import type { Slot } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, Chips, ErrorText, Eyebrow, H1, H2, Loading, P } from "@/ui/kit";
import { DateTimePicker, groupByDay } from "@/ui/mentorship";

const DURATIONS = [30, 45, 60].map((d) => ({ value: String(d), label: `${d} min` }));

export default function Availability() {
  const { data: slots, setData, error, refreshing, refresh } = useLoad(() => api<Slot[]>("/mentor/slots"), "slots");
  const [when, setWhen] = useState<string | null>(null);
  const [duration, setDuration] = useState("45");
  const [repeat, setRepeat] = useState("1");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function add() {
    if (!when) return;
    setBusy(true);
    setActionError(null);
    const created: Slot[] = [];
    try {
      // Optionally repeat the same time weekly.
      for (let w = 0; w < Number(repeat); w++) {
        const t = new Date(new Date(when).getTime() + w * 7 * 86400000).toISOString();
        created.push(await api<Slot>("/mentor/slots", { method: "POST", body: { starts_at: t, duration_min: Number(duration) } }));
      }
      setWhen(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not add that time");
    } finally {
      if (created.length) setData((s) => [...(s ?? []), ...created].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
      setBusy(false);
    }
  }

  async function remove(slot: Slot) {
    setActionError(null);
    try {
      await api(`/mentor/slots/${slot.id}`, { method: "DELETE" });
      setData((s) => (s ?? []).filter((x) => x.id !== slot.id));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not remove");
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} keyboardShouldPersistTaps="handled">
        <Eyebrow>Availability</Eyebrow>
        <H1>When can students book you?</H1>
        <P>Open times you can reliably keep. Students pick one, and you accept or decline the request.</P>

        <Card>
          <H2>Open a time</H2>
          <DateTimePicker value={when} onChange={setWhen} />
          <Chips label="Length" options={DURATIONS} value={duration} onChange={setDuration} />
          <Chips label="Repeat weekly" options={[{ value: "1", label: "Just once" }, { value: "4", label: "4 weeks" }, { value: "8", label: "8 weeks" }]} value={repeat} onChange={setRepeat} />
          <ErrorText error={actionError} />
          <Button title="Add time" onPress={add} loading={busy} disabled={!when} />
        </Card>

        <H2>Your open times</H2>
        <ErrorText error={error} />
        {!slots && !error && <Loading />}
        {slots?.length === 0 && <P>No times open yet.</P>}
        {slots &&
          groupByDay(slots).map((g) => (
            <View key={g.key} style={{ gap: 8 }}>
              <Text style={{ fontWeight: "700", color: C.ink }}>{g.day}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {g.items.map((sl) => (
                  <Pressable
                    key={sl.id}
                    disabled={sl.is_booked}
                    onPress={() => remove(sl)}
                    accessibilityRole="button"
                    accessibilityLabel={sl.is_booked ? `${formatTime(new Date(sl.starts_at))}, requested` : `Remove ${formatTime(new Date(sl.starts_at))}`}
                    style={{
                      flexDirection: "row", gap: 6, alignItems: "center", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1,
                      borderColor: sl.is_booked ? C.accent : C.line, backgroundColor: sl.is_booked ? "#f6e7cc" : C.white,
                    }}
                  >
                    <Text style={{ color: C.inkSoft, fontSize: 13 }}>{formatTime(new Date(sl.starts_at))} · {sl.duration_min}m</Text>
                    <Text style={{ color: sl.is_booked ? "#0b7a62" : C.muted, fontSize: 12 }}>{sl.is_booked ? "requested" : "✕"}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
