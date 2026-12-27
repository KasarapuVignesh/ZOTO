import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { formatDateTime, formatINR, MENTOR_BOOKING_STATUS } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { C, Card, Chips, ErrorText, Eyebrow, Loading, P } from "@/ui/kit";
import { StatusPill } from "@/ui/mentorship";

const FILTERS = [
  { value: "action", label: "Needs action" },
  { value: "requested", label: "Requested" },
  { value: "accepted", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
];

export default function ManageSessions() {
  const [filter, setFilter] = useState("action");
  const qs = filter === "action" ? "needs_action=true" : filter === "all" ? "" : `status=${filter}`;
  const { data, error, refreshing, refresh } = useLoad(() => api<{ items: Booking[] }>(`/bookings?${qs}`), `bookings-${filter}`);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <Eyebrow>All sessions</Eyebrow>
        <Chips options={FILTERS} value={filter} onChange={setFilter} />
        <ErrorText error={error} />
        {!data && !error && <Loading />}
        {data?.items.length === 0 && <P>{filter === "action" ? "Nothing needs you right now." : "No sessions here."}</P>}
        {data?.items.map((b) => (
          <Pressable key={b.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/booking/[id]", params: { id: String(b.id) } })}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text style={{ fontWeight: "700", color: C.ink, flex: 1 }} numberOfLines={1}>{b.code} · {b.topic}</Text>
                <Text style={{ fontWeight: "700", color: C.ink }}>{formatINR(b.fee_inr)}</Text>
              </View>
              <Text style={{ color: C.muted, fontSize: 13 }}>{b.student.name} → {b.mentor.name} · {b.service_name}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <StatusPill status={b.status} label={MENTOR_BOOKING_STATUS[b.status]} />
                <Text style={{ color: C.inkSoft, fontSize: 12 }}>{b.scheduled_at ? formatDateTime(b.scheduled_at) : "Time not set"}</Text>
              </View>
              <Text style={{ color: C.muted, fontSize: 12 }}>
                Payment: {b.payment_status}
                {b.status === "completed" && b.payment_status === "paid" ? ` · mentor ${b.payout_status === "paid" ? "paid" : `owed ${formatINR(b.mentor_payout_inr)}`}` : ""}
              </Text>
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
