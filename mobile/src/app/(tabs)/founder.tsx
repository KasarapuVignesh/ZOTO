import { router } from "expo-router";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatLakh } from "@/lib/format";
import type { Dashboard } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H2, Loading, P } from "@/ui/kit";

export default function Overview() {
  const year = Math.max(new Date().getFullYear(), 2027);
  const { data: d, error, refreshing, refresh } = useLoad(() => api<Dashboard>(`/dashboard?year=${year}`), `dash-${year}`);
  const m = d?.mentorship;
  const programmes = d?.streams.find((s) => s.stream === "programmes");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <Eyebrow>Founder overview</Eyebrow>
        <ErrorText error={error} />
        {!d && !error && <Loading />}
        {d && m && (
          <>
            {(m.awaiting_payment > 0 || m.payouts_due > 0 || m.awaiting_mentor > 0) && (
              <Card style={{ backgroundColor: "#fbf0d9", borderColor: "#fbf0d9" }}>
                <Text style={{ color: "#7a5200", fontWeight: "700" }}>Needs you</Text>
                {m.awaiting_payment > 0 && <Text style={{ color: "#7a5200" }}>• {m.awaiting_payment} accepted session(s) waiting for payment check</Text>}
                {m.payouts_due > 0 && <Text style={{ color: "#7a5200" }}>• {formatINR(m.payouts_due)} to pay mentors</Text>}
                {m.awaiting_mentor > 0 && <Text style={{ color: "#7a5200" }}>• {m.awaiting_mentor} request(s) waiting on mentors</Text>}
                <Button title="Open sessions" variant="secondary" onPress={() => router.navigate("/manage")} />
              </Card>
            )}

            <Card dark>
              <Text style={{ color: "#cdb8c5", fontSize: 13 }}>Mentorship this month</Text>
              <Text style={{ color: C.white, fontSize: 30, fontWeight: "800" }}>
                {m.completed_this_month} <Text style={{ fontSize: 16, color: "#cdb8c5", fontWeight: "500" }}>of {m.target_sessions} sessions</Text>
              </Text>
              <View style={{ height: 8, borderRadius: 8, backgroundColor: "#55304a", overflow: "hidden" }}>
                <View style={{ height: 8, width: `${Math.min(100, (m.completed_this_month / Math.max(1, m.target_sessions)) * 100)}%`, backgroundColor: C.accent }} />
              </View>
              <Text style={{ color: "#dccbd5", fontSize: 13 }}>
                {formatINR(m.revenue_this_month)} collected · {m.requests_this_month} new requests · {m.upcoming} confirmed upcoming
              </Text>
            </Card>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <Tile label="Students signed up" value={String(m.students_registered)} />
              <Tile label="Bookable mentors" value={String(m.mentors_bookable)} />
            </View>

            {programmes && (
              <Card>
                <Text style={{ fontWeight: "700", color: C.ink }}>Student revenue {d.year} (programmes + sessions)</Text>
                <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink }}>
                  {formatLakh(programmes.collected)} <Text style={{ fontSize: 14, color: C.muted, fontWeight: "500" }}>of {formatLakh(programmes.target)} target</Text>
                </Text>
                <View style={{ height: 6, borderRadius: 6, backgroundColor: C.line, overflow: "hidden" }}>
                  <View style={{ height: 6, width: `${Math.min(100, (programmes.collected / Math.max(1, programmes.target)) * 100)}%`, backgroundColor: C.brand }} />
                </View>
              </Card>
            )}

            <Card>
              <Text style={{ fontWeight: "700", color: C.ink }}>Programmes this month</Text>
              <P>
                {d.students.applications_this_month}/{d.students.targets.applications} applications · {d.students.paid_enrolments_this_month}/
                {d.students.targets.paid_enrolments} paid · {d.students.active_students} active
              </P>
              {d.students.next_batch && (
                <Text style={{ color: C.muted, fontSize: 12 }}>
                  Next batch {formatDate(d.students.next_batch.start_date)}: {d.students.next_batch.seats_taken}/{d.students.next_batch.capacity} seats
                </Text>
              )}
            </Card>

            <H2>Whole company · {d.year}</H2>
            <Card>
              <Text style={{ color: C.inkSoft }}>
                {formatLakh(d.invoiced)} of {formatLakh(d.target_total)} ({d.progress_pct}%) · plan by today {d.expected_pct_by_today}%
              </Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>Leads, clients and invoices are in the web console.</Text>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, gap: 2 }}>
      <Text style={{ color: C.ink, fontSize: 24, fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: C.muted, fontSize: 12 }}>{label}</Text>
    </Card>
  );
}
