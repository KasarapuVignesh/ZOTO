import { router, useLocalSearchParams } from "expo-router";
import { Linking, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatINR, formatTime } from "@/lib/format";
import type { MentorDetail } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H2, Loading, P } from "@/ui/kit";
import { Avatar, groupByDay, Stars } from "@/ui/mentorship";

export default function MentorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { data: m, error, refreshing, refresh } = useLoad(() => api<MentorDetail>(`/public/mentors/${id}`), `mentor-${id}`);

  if (!m) return <View style={{ flex: 1, padding: 20 }}><ErrorText error={error} />{!error && <Loading />}</View>;

  const canBook = m.accepting_bookings && (!user || user.role === "student");
  const book = () =>
    user ? router.push({ pathname: "/book/[id]", params: { id: String(m.id) } }) : router.push({ pathname: "/login", params: { next: `/book/${m.id}` } });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <View style={{ alignItems: "center", gap: 8 }}>
          <Avatar name={m.name} url={m.photo_url} size={88} />
          <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink, textAlign: "center" }}>{m.name}</Text>
          <Text style={{ color: C.inkSoft, textAlign: "center" }}>{[m.title, m.company].filter(Boolean).join(" · ")}</Text>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Stars rating={m.rating} count={m.ratings_count} />
            {m.years_experience != null && <Text style={{ color: C.muted, fontSize: 12 }}>{m.years_experience} years experience</Text>}
            <Text style={{ color: C.muted, fontSize: 12 }}>{m.sessions_completed} session{m.sessions_completed === 1 ? "" : "s"}</Text>
          </View>
          {m.linkedin_url && (
            <Text style={{ color: C.brand, fontWeight: "600" }} onPress={() => Linking.openURL(m.linkedin_url!)} accessibilityRole="link">
              LinkedIn profile ↗
            </Text>
          )}
        </View>

        <ErrorText error={error} />

        {m.bio ? (
          <Card>
            <Eyebrow>About</Eyebrow>
            <P muted={false}>{m.bio}</P>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {m.expertise.map((e) => (
                <View key={e} style={{ backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 12, color: "#731444" }}>{e}</Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        <H2>Sessions</H2>
        {m.services.map((svc) => (
          <Card key={svc.slug}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ flex: 1, fontWeight: "700", color: C.ink, fontSize: 16 }}>{svc.name}</Text>
              <Text style={{ fontWeight: "800", color: C.ink, fontSize: 16 }}>{formatINR(svc.price_inr)}</Text>
            </View>
            <P>{svc.summary}</P>
            <Text style={{ color: C.muted, fontSize: 12 }}>{svc.duration_label}</Text>
          </Card>
        ))}

        <H2>Open times</H2>
        {!m.accepting_bookings ? (
          <P>This mentor isn&apos;t taking new bookings right now.</P>
        ) : m.open_slots.length === 0 ? (
          <P>No open times listed. You can still send a request with times that suit you.</P>
        ) : (
          <Card>
            {groupByDay(m.open_slots.slice(0, 12)).map((g) => (
              <View key={g.key} style={{ gap: 4 }}>
                <Text style={{ fontWeight: "700", color: C.ink }}>{g.day}</Text>
                <Text style={{ color: C.muted }}>{g.items.map((sl) => formatTime(new Date(sl.starts_at))).join("  ·  ")}</Text>
              </View>
            ))}
          </Card>
        )}

        {m.reviews.length > 0 && (
          <>
            <H2>What students say</H2>
            {m.reviews.map((r, i) => (
              <Card key={i}>
                <Text style={{ color: C.warn }}>{"★".repeat(r.rating)}<Text style={{ color: C.line }}>{"★".repeat(5 - r.rating)}</Text></Text>
                {r.text ? <P muted={false}>{r.text}</P> : null}
                <Text style={{ color: C.muted, fontSize: 12 }}>{formatDate(r.date)}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {canBook && (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 16 + insets.bottom, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line }}>
          <Button title={user ? "Book a session" : "Sign in to book"} onPress={book} />
        </View>
      )}
    </View>
  );
}
