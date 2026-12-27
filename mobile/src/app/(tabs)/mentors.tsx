import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import type { MentorAdmin } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H1, Loading, P, Pill } from "@/ui/kit";
import { Avatar } from "@/ui/mentorship";

export default function ManageMentors() {
  const { data, error, refreshing, refresh } = useLoad(() => api<MentorAdmin[]>("/mentors"), "admin-mentors");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <Eyebrow>Mentors</Eyebrow>
        <H1>Prices, payouts & logins</H1>
        <P>Set each mentor&apos;s session prices and share, publish them, and create their app login.</P>
        <Button title="Add mentor" onPress={() => router.push({ pathname: "/manage-mentor/[id]", params: { id: "new" } })} />
        <ErrorText error={error} />
        {!data && !error && <Loading />}
        {data?.map((m) => (
          <Pressable key={m.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/manage-mentor/[id]", params: { id: String(m.id) } })}>
            <Card>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <Avatar name={m.name} url={m.photo_url} size={44} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: "700", color: C.ink }}>{m.name}</Text>
                  <Text style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>{[m.title, m.company].filter(Boolean).join(" · ")}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Pill text={m.is_public && m.is_active ? "LISTED" : "HIDDEN"} tone={m.is_public && m.is_active ? "good" : "muted"} />
                <Pill text={m.accepting_bookings ? "BOOKINGS OPEN" : "PAUSED"} tone={m.accepting_bookings ? "brand" : "muted"} />
                <Pill text={m.account_email ? "HAS LOGIN" : "NO LOGIN"} tone={m.account_email ? "brand" : "warn"} />
                <Pill text={`${m.payout_pct}% SHARE`} tone="muted" />
              </View>
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
