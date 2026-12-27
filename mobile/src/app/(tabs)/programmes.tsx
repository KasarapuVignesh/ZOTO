import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { formatDate, formatINR, PROGRAMME_KIND_LABEL } from "@/lib/format";
import type { Programme } from "@/lib/types";
import { Button, C, Card, Check, ErrorText, Eyebrow, H1, H2, Loading, P, Pill } from "@/ui/kit";

export default function Programmes() {
  const [items, setItems] = useState<Programme[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      api<Programme[]>("/public/programmes").then(
        (data) => { setItems(data); setError(null); },
        (e) => setError(e instanceof Error ? e.message : "Could not load programmes"),
      ),
    [],
  );
  useEffect(() => {
    api<Programme[]>("/public/programmes").then(setItems, (e) => setError(e.message));
  }, []);

  const main = items?.filter((p) => p.kind !== "service") ?? [];
  const services = items?.filter((p) => p.kind === "service") ?? [];
  const apply = (slug: string) => router.push({ pathname: "/apply", params: { slug } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 48 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        <Eyebrow>Work on a real project</Eyebrow>
        <H1>Industry Experience Programmes</H1>
        <P>
          Learn how real software teams work: live sessions with working engineers, a full-stack project with Git and
          pull requests, mentor code reviews, resume preparation and a mock interview.
        </P>
        <Card style={{ backgroundColor: "#fbf0d9", borderColor: "#fbf0d9" }}>
          <Text style={{ color: "#7a5200", fontSize: 13, lineHeight: 19 }}>
            Training and project experience — not a job, internship or placement guarantee. Student projects are never used for client work.
          </Text>
        </Card>
        <ErrorText error={error} />
        {!items && !error && <Loading />}

        {main.map((p) => {
          const next = p.upcoming_batches[0];
          const featured = p.kind === "experience_month";
          return (
            <Card key={p.id} dark={featured}>
              <Pill text={PROGRAMME_KIND_LABEL[p.kind]?.toUpperCase() ?? p.kind} tone={featured ? "good" : "brand"} />
              <Text style={{ fontSize: 20, fontWeight: "700", color: featured ? C.white : C.ink }}>{p.name}</Text>
              <Text style={{ color: featured ? "#dccbd5" : C.muted, fontSize: 13 }}>{p.duration_label}</Text>
              <Text style={{ fontSize: 32, fontWeight: "800", color: featured ? C.white : C.ink }}>{formatINR(p.price_inr)}</Text>
              <View style={{ gap: 6 }}>
                {p.includes.map((i) => (
                  <View key={i} style={{ flexDirection: "row", gap: 10 }}>
                    <Text style={{ color: C.accent, fontWeight: "700" }}>✓</Text>
                    <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: featured ? "#f1e7ec" : C.inkSoft }}>{i}</Text>
                  </View>
                ))}
              </View>
              <Text style={{ color: featured ? "#dccbd5" : C.muted, fontSize: 13 }}>
                {next
                  ? `Next batch: ${formatDate(next.start_date)} · ${next.seats_left} seat${next.seats_left === 1 ? "" : "s"} left`
                  : "Next batch dates announced soon"}
              </Text>
              <Button title="Apply" variant={featured ? "secondary" : "primary"} onPress={() => apply(p.slug)} />
            </Card>
          );
        })}

        {main.some((p) => p.syllabus.length > 0) && (
          <>
            <Eyebrow>Syllabus</Eyebrow>
            {main.filter((p) => p.kind === "experience_month").map((p) => (
              <Card key={p.id}>
                <H2>{p.name}</H2>
                {p.syllabus.map((block) => (
                  <View key={block.title} style={{ gap: 4 }}>
                    <Text style={{ fontWeight: "700", color: C.ink }}>{block.title}</Text>
                    {block.items.map((i) => <Text key={i} style={{ color: C.muted, fontSize: 14 }}>• {i}</Text>)}
                  </View>
                ))}
                {p.technologies.length > 0 && <P>Technologies: {p.technologies.join(", ")}</P>}
              </Card>
            ))}
          </>
        )}

        <Eyebrow>How projects are reviewed</Eyebrow>
        <Card>
          <Check>A project brief written like a real client requirement, broken into tickets</Check>
          <Check>You work in branches and open pull requests</Check>
          <Check>An industry mentor reviews each pull request</Check>
          <Check>Demo, score and written feedback at the end</Check>
          <Check>Certificate when attendance is 75%+, the project is submitted and scores 60+</Check>
        </Card>

        {services.length > 0 && (
          <>
            <Eyebrow>1:1 sessions with mentors</Eyebrow>
            {services.map((s) => (
              <Card key={s.id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                  <Text style={{ flex: 1, fontSize: 16, fontWeight: "700", color: C.ink }}>{s.name}</Text>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>{formatINR(s.price_inr)}</Text>
                </View>
                <P>{s.summary}</P>
                <Text style={{ color: C.brand, fontWeight: "600" }} onPress={() => router.navigate("/")}>Book with a mentor →</Text>
              </Card>
            ))}
          </>
        )}

        <Text style={{ color: C.muted, fontSize: 12, textAlign: "center" }} onPress={() => Linking.openURL("https://zoto.com/programme-terms")}>
          Programme terms, refund and certificate policy →
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
