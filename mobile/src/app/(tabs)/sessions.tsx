import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Booking, MyEnrolment } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H1, H2, Loading, P, Pill } from "@/ui/kit";
import { Avatar, StatusPill } from "@/ui/mentorship";

export default function Sessions() {
  const { user } = useAuth();
  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
        <View style={{ padding: 20, gap: 16 }}>
          <Eyebrow>My sessions</Eyebrow>
          <H1>Your mentor sessions live here</H1>
          <P>Create a free student account to book mentors and track your sessions, payments and feedback.</P>
          <Button title="Create student account" onPress={() => router.push("/register")} />
          <Button title="I already have an account" variant="secondary" onPress={() => router.push("/login")} />
        </View>
      </SafeAreaView>
    );
  }
  return <MySessions />;
}

function MySessions() {
  const { data, error, refreshing, refresh } = useLoad(
    () => Promise.all([api<Booking[]>("/app/bookings"), api<MyEnrolment[]>("/app/enrolments")]),
    "my-sessions",
  );
  const [bookings, enrolments] = data ?? [null, null];
  const active = bookings?.filter((b) => ["requested", "accepted", "confirmed"].includes(b.status)) ?? [];
  const past = bookings?.filter((b) => !["requested", "accepted", "confirmed"].includes(b.status)) ?? [];
  const toRate = past.filter((b) => b.status === "completed" && !b.student_rating);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <Eyebrow>My sessions</Eyebrow>
        <ErrorText error={error} />
        {!data && !error && <Loading />}

        {bookings && bookings.length === 0 && (
          <Card>
            <H2>No sessions yet</H2>
            <P>Find a mentor who works on what you want to learn, and book your first 1:1.</P>
            <Button title="Find a mentor" onPress={() => router.navigate("/")} />
          </Card>
        )}

        {toRate.length > 0 && (
          <Card style={{ backgroundColor: "#fbf0d9", borderColor: "#fbf0d9" }}>
            <Text style={{ color: "#7a5200", fontWeight: "600" }}>
              Rate your session with {toRate[0].mentor.name}. It helps other students choose.
            </Text>
          </Card>
        )}

        {active.length > 0 && <H2>Upcoming & pending</H2>}
        {active.map((b) => <BookingRow key={b.id} b={b} />)}
        {past.length > 0 && <H2>Past</H2>}
        {past.map((b) => <BookingRow key={b.id} b={b} />)}

        {enrolments && enrolments.length > 0 && (
          <>
            <H2>My programmes</H2>
            {enrolments.map((e) => (
              <Card key={e.id}>
                <Text style={{ fontWeight: "700", color: C.ink, fontSize: 16 }}>{e.programme_name}</Text>
                <Pill text={e.status.toUpperCase()} tone={e.status === "completed" ? "good" : "brand"} />
                <P>
                  {e.batch_name ? `${e.batch_name} · starts ${formatDate(e.batch_start)}` : "Batch to be assigned"} · fee {e.payment_status}
                </P>
                {e.attendance_pct != null && <P>Attendance {e.attendance_pct}%{e.review_score != null ? ` · project score ${e.review_score}/100` : ""}</P>}
                {e.certificate_no && <Text style={{ color: C.accent, fontWeight: "700" }}>Certificate {e.certificate_no}</Text>}
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function BookingRow({ b }: { b: Booking }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/booking/[id]", params: { id: String(b.id) } })}>
      <Card>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <Avatar name={b.mentor.name} url={b.mentor.photo_url} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontWeight: "700", color: C.ink }} numberOfLines={1}>{b.topic}</Text>
            <Text style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>{b.mentor.name} · {b.service_name}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <StatusPill status={b.status} />
          <Text style={{ color: C.inkSoft, fontSize: 12 }}>{b.scheduled_at ? formatDateTime(b.scheduled_at) : "Time to be set"}</Text>
        </View>
      </Card>
    </Pressable>
  );
}
