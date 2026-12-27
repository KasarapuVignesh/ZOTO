import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatINR, MENTOR_BOOKING_STATUS } from "@/lib/format";
import type { Booking, MentorSummary } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { C, Card, Chips, ErrorText, Eyebrow, H1, H2, Loading, P } from "@/ui/kit";
import { Avatar, Stars, StatusPill } from "@/ui/mentorship";

export default function MentorSessions() {
  const { user } = useAuth();
  const [scope, setScope] = useState<"open" | "all">("open");
  const { data, error, refreshing, refresh } = useLoad(
    () => Promise.all([api<MentorSummary>("/mentor/summary"), api<Booking[]>(`/mentor/bookings?scope=${scope}`)]),
    `mentor-${scope}`,
  );
  const [summary, bookings] = data ?? [null, null];
  const requests = bookings?.filter((b) => b.status === "requested") ?? [];
  const rest = bookings?.filter((b) => b.status !== "requested") ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <Eyebrow>Mentor · {user?.full_name}</Eyebrow>
        <H1>Your sessions</H1>
        <ErrorText error={error} />
        {!data && !error && <Loading />}

        {summary && (
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Tile label="New requests" value={String(summary.pending_requests)} highlight={summary.pending_requests > 0} />
            <Tile label="Upcoming" value={String(summary.upcoming_sessions)} />
            <Tile label="Completed" value={String(summary.completed_sessions)} />
          </View>
        )}
        {summary && (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: C.muted }}>Earnings pending</Text>
              <Text style={{ color: C.ink, fontWeight: "700" }}>{formatINR(summary.earnings_pending_inr)}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: C.muted }}>Paid to you</Text>
              <Text style={{ color: C.ink, fontWeight: "700" }}>{formatINR(summary.earnings_paid_inr)}</Text>
            </View>
            <Stars rating={summary.rating} count={summary.ratings_count} />
          </Card>
        )}

        <Chips options={[{ value: "open", label: "Active" }, { value: "all", label: "All history" }]} value={scope} onChange={(v) => setScope(v as "open" | "all")} />

        {requests.length > 0 && <H2>Needs your reply</H2>}
        {requests.map((b) => <Row key={b.id} b={b} />)}
        {rest.length > 0 && <H2>{scope === "open" ? "Upcoming" : "History"}</H2>}
        {rest.map((b) => <Row key={b.id} b={b} />)}
        {bookings && bookings.length === 0 && (
          <Card>
            <P>No sessions yet. Open some times in Availability so students can book you.</P>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Card style={{ flex: 1, gap: 2, padding: 14, ...(highlight ? { borderColor: C.brand, borderWidth: 2 } : null) }}>
      <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink }}>{value}</Text>
      <Text style={{ color: C.muted, fontSize: 12 }}>{label}</Text>
    </Card>
  );
}

function Row({ b }: { b: Booking }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/booking/[id]", params: { id: String(b.id) } })}>
      <Card>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <Avatar name={b.student.name} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontWeight: "700", color: C.ink }} numberOfLines={1}>{b.topic}</Text>
            <Text style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>
              {b.student.name}{b.student.college ? ` · ${b.student.college}` : ""}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <StatusPill status={b.status} label={MENTOR_BOOKING_STATUS[b.status]} />
          <Text style={{ color: C.inkSoft, fontSize: 12 }}>{b.scheduled_at ? formatDateTime(b.scheduled_at) : b.preferred_time ?? ""}</Text>
        </View>
        <Text style={{ color: C.muted, fontSize: 12 }}>{b.service_name}</Text>
      </Card>
    </Pressable>
  );
}
