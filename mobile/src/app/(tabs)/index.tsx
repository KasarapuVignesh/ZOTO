import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatINR } from "@/lib/format";
import type { MentorCard } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { C, Card, Chips, ErrorText, Eyebrow, H1, Loading, P, s } from "@/ui/kit";
import { Avatar, Stars } from "@/ui/mentorship";

const TOPICS = ["All", "Backend", "Frontend", "Full-stack", "Databases", "Interviews", "Resume", "Career", "DevOps", "Data & AI"];

export default function Mentors() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("All");
  const { data, error, refreshing, refresh } = useLoad(() => api<MentorCard[]>("/public/mentors"), "mentors");

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = (data ?? []).filter((m) => {
    const hay = [m.name, m.title, m.company, m.bio, ...m.expertise].join(" ").toLowerCase();
    if (topic !== "All" && !hay.includes(topic.toLowerCase())) return false;
    return words.every((w) => hay.includes(w));
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <FlatList
        data={list}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 48 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <Eyebrow>{user ? `Hi ${user.full_name.split(" ")[0]}` : "ZOTO for students"}</Eyebrow>
            <H1>Learn from people who build software for a living</H1>
            <P>Pick a mentor, book a 1:1 session, and get guidance on your project, code, resume or interviews.</P>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search by skill, company or name"
              placeholderTextColor="#a8949f"
              style={s.input}
              accessibilityLabel="Search mentors"
              returnKeyType="search"
            />
            <Chips options={TOPICS.map((t) => ({ value: t, label: t }))} value={topic} onChange={setTopic} />
            <ErrorText error={error} />
            {!data && !error && <Loading />}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Card>
              <Text style={{ fontWeight: "700", color: C.ink }}>No mentors match yet</Text>
              <P>Try another skill, or clear the search. New mentors join every month.</P>
            </Card>
          ) : undefined
        }
        renderItem={({ item: m }) => <MentorRow m={m} />}
      />
    </SafeAreaView>
  );
}

function MentorRow({ m }: { m: MentorCard }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.name}, ${m.title ?? "mentor"}`}
      onPress={() => router.push({ pathname: "/mentor/[id]", params: { id: String(m.id) } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <Card>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <Avatar name={m.name} url={m.photo_url} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>{m.name}</Text>
            <Text style={{ color: C.inkSoft, fontSize: 13 }} numberOfLines={2}>
              {[m.title, m.company].filter(Boolean).join(" · ")}
            </Text>
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center", marginTop: 2 }}>
              <Stars rating={m.rating} count={m.ratings_count || undefined} />
              {m.years_experience != null && <Text style={{ color: C.muted, fontSize: 12 }}>{m.years_experience} yrs exp</Text>}
              {m.sessions_completed > 0 && <Text style={{ color: C.muted, fontSize: 12 }}>{m.sessions_completed} session{m.sessions_completed === 1 ? "" : "s"}</Text>}
            </View>
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {m.expertise.slice(0, 4).map((e) => (
            <View key={e} style={{ backgroundColor: C.canvas, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontSize: 12, color: C.inkSoft }}>{e}</Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
          <Text style={{ color: m.accepting_bookings ? C.inkSoft : C.muted, fontSize: 13 }}>
            {!m.accepting_bookings ? "Not taking bookings" : m.next_slot ? `Next: ${formatDateTime(m.next_slot)}` : "Request a time"}
          </Text>
          {m.from_price_inr != null && (
            <Text style={{ color: C.ink, fontWeight: "700" }}>from {formatINR(m.from_price_inr)}</Text>
          )}
        </View>
      </Card>
    </Pressable>
  );
}
