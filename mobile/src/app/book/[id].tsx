import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatINR, formatTime } from "@/lib/format";
import type { Booking, MentorDetail } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H2, Input, Loading, P, s, Screen } from "@/ui/kit";
import { Avatar, groupByDay } from "@/ui/mentorship";

export default function Book() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { data: m, error: loadError } = useLoad(() => api<MentorDetail>(`/public/mentors/${id}`), `book-${id}`);
  const [service, setService] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [preferred, setPreferred] = useState("");
  const [topic, setTopic] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <Screen>
        <H2>Sign in to book</H2>
        <P>Create a free student account to request sessions with mentors.</P>
        <Button title="Sign in" onPress={() => router.replace({ pathname: "/login", params: { next: `/book/${id}` } })} />
      </Screen>
    );
  }
  if (user.role !== "student") {
    return <Screen><P>Only student accounts can book sessions.</P></Screen>;
  }
  if (!m) return <Screen><ErrorText error={loadError} />{!loadError && <Loading />}</Screen>;

  const chosen = m.services.find((x) => x.slug === service) ?? null;
  const hasSlots = m.open_slots.length > 0;
  const timeOk = slotId != null || preferred.trim().length >= 3;
  const ready = chosen && timeOk && topic.trim().length >= 3;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const b = await api<Booking>("/app/bookings", {
        method: "POST",
        body: {
          mentor_id: m!.id,
          service_slug: service,
          slot_id: slotId,
          preferred_time: slotId ? null : preferred.trim(),
          topic: topic.trim(),
          details: details.trim() || null,
        },
      });
      router.replace({ pathname: "/booking/[id]", params: { id: String(b.id), fresh: "1" } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your request");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Avatar name={m.name} url={m.photo_url} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", color: C.ink, fontSize: 16 }}>{m.name}</Text>
          <Text style={{ color: C.muted, fontSize: 13 }}>{[m.title, m.company].filter(Boolean).join(" · ")}</Text>
        </View>
      </View>

      <Eyebrow>1 · What do you need?</Eyebrow>
      {m.services.map((svc) => {
        const on = svc.slug === service;
        return (
          <Pressable key={svc.slug} onPress={() => setService(svc.slug)} accessibilityRole="radio" accessibilityState={{ checked: on }}>
            <Card style={on ? { borderColor: C.brand, borderWidth: 2 } : undefined}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <Text style={{ flex: 1, fontWeight: "700", color: C.ink }}>{svc.name}</Text>
                <Text style={{ fontWeight: "800", color: C.ink }}>{formatINR(svc.price_inr)}</Text>
              </View>
              <Text style={{ color: C.muted, fontSize: 13 }}>{svc.duration_label}</Text>
            </Card>
          </Pressable>
        );
      })}

      <Eyebrow>2 · When?</Eyebrow>
      {hasSlots && (
        <View style={{ gap: 12 }}>
          {groupByDay(m.open_slots).map((g) => (
            <View key={g.key} style={{ gap: 8 }}>
              <Text style={s.label}>{g.day}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {g.items.map((sl) => {
                  const on = sl.id === slotId;
                  return (
                    <Pressable
                      key={sl.id}
                      onPress={() => setSlotId(on ? null : sl.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      style={[s.chip, on && { backgroundColor: C.brand, borderColor: C.brand }]}
                    >
                      <Text style={{ color: on ? C.white : C.inkSoft, fontSize: 13 }}>{formatTime(new Date(sl.starts_at))}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}
      {slotId == null && (
        <Input
          label={hasSlots ? "None of these work? Suggest times instead" : "When are you free?"}
          value={preferred}
          onChangeText={setPreferred}
          placeholder="e.g. Weekdays after 7 pm, or Saturday morning"
        />
      )}

      <Eyebrow>3 · What should the mentor know?</Eyebrow>
      <Input label="Topic" value={topic} onChangeText={setTopic} placeholder="e.g. Review my FastAPI + React project" maxLength={200} />
      <Input
        label="Details (optional)"
        value={details}
        onChangeText={setDetails}
        multiline
        placeholder="Share your GitHub link, what you've tried, and what you want to get out of the session."
        maxLength={3000}
      />

      <Card style={{ backgroundColor: C.brandSoft, borderColor: C.brandSoft }}>
        <Text style={{ color: C.inkSoft, fontSize: 13, lineHeight: 19 }}>
          How it works: the mentor accepts your request → you pay {chosen ? formatINR(chosen.price_inr) : "the session fee"} → you get the
          meeting link. You only pay after the mentor accepts. Guidance and feedback only — no job or internship guarantee.
        </Text>
      </Card>
      <ErrorText error={error} />
      <Button title="Send request" onPress={submit} loading={busy} disabled={!ready} />
    </Screen>
  );
}
