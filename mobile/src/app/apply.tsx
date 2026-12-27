import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatINR, SKILL_LEVELS } from "@/lib/format";
import type { Programme, PublicOptions } from "@/lib/types";
import { Button, C, Card, Chips, ErrorText, H2, Input, Loading, P } from "@/ui/kit";

const EMAIL = "hello@zoto.com";
const YEARS = ["2nd year", "3rd year", "4th year", "BCA", "MCA", "Recent graduate", "Working / job seeker"];
const INTERESTS = ["Frontend (React)", "Backend (Python / FastAPI)", "Full-stack", "Databases & SQL", "Git & GitHub", "Cloud & DevOps", "Data & AI"];

/** Student application from the app (source: mobile_app). Payment happens after the team confirms the seat. */
export default function Apply() {
  const params = useLocalSearchParams<{ slug?: string }>();
  const [programmes, setProgrammes] = useState<Programme[] | null>(null);
  const [years, setYears] = useState(YEARS);
  const [interestOptions, setInterestOptions] = useState(INTERESTS);
  const [slug, setSlug] = useState(params.slug ?? "");
  const [batchId, setBatchId] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", college: "", course: "", year: "", skill: "", github: "", motivation: "" });
  const [interests, setInterests] = useState<string[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ack, setAck] = useState<{ reference: string; message: string } | null>(null);

  useEffect(() => {
    api<Programme[]>("/public/programmes").then(
      (list) => {
        setProgrammes(list);
        setSlug((cur) => cur || (list.find((p) => p.kind === "experience_month") ?? list[0])?.slug || "");
      },
      (e) => setError(e instanceof Error ? e.message : "Could not load programmes"),
    );
    api<PublicOptions>("/public/options").then(
      (o) => {
        if (o.student_years?.length) setYears(o.student_years);
        if (o.student_interests?.length) setInterestOptions(o.student_interests);
      },
      () => {},
    );
  }, []);

  const programme = programmes?.find((p) => p.slug === slug);
  const batches = programme?.upcoming_batches.filter((b) => b.seats_left > 0) ?? [];
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    setError(null);
    if (!programme) return setError("Choose a programme.");
    if (form.name.trim().length < 2 || !form.email.includes("@") || form.phone.trim().length < 8) {
      return setError("Please add your name, a valid email and phone number.");
    }
    if (form.college.trim().length < 2 || form.course.trim().length < 2 || !form.year || !form.skill) {
      return setError("Please add your college, course, year of study and skill level.");
    }
    if (!accepted) return setError("Please accept the programme terms and refund policy.");
    setBusy(true);
    try {
      const res = await api<{ reference: string; message: string }>("/public/applications", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          college: form.college.trim(),
          course: form.course.trim(),
          year_of_study: form.year,
          interests,
          skill_level: form.skill,
          programme_id: programme.id,
          batch_id: batchId ? Number(batchId) : null,
          github_url: form.github.trim() || null,
          motivation: form.motivation.trim() || null,
          source: "mobile_app",
          accept_terms: true,
        },
      });
      setAck(res);
    } catch (e) {
      setError(e instanceof ApiError && e.status !== 0 ? e.message : `We couldn't send this. Please email ${EMAIL}.`);
    } finally {
      setBusy(false);
    }
  }

  if (ack) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Card style={{ borderColor: C.accent }}>
          <Text style={{ color: "#0b7a62", fontWeight: "700" }}>APPLICATION RECEIVED · {ack.reference}</Text>
          <H2>Thank you for applying.</H2>
          <P>{ack.message}</P>
          <P>Please don&apos;t pay anyone before you receive our confirmation email from {EMAIL}.</P>
        </Card>
      </ScrollView>
    );
  }

  if (!programmes) return error ? <View style={{ padding: 20 }}><ErrorText error={error} /></View> : <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <P>No payment now. We review your application within two working days, confirm your seat, then send payment details.</P>
        <Chips
          label="Programme *"
          options={programmes.map((p) => ({ value: p.slug, label: `${p.name} · ${formatINR(p.price_inr)}` }))}
          value={slug}
          onChange={(v) => { setSlug(v); setBatchId(""); }}
        />
        {batches.length > 0 && (
          <Chips
            label="Batch"
            options={batches.map((b) => ({ value: String(b.id), label: `${formatDate(b.start_date)} · ${b.seats_left} left` }))}
            value={batchId}
            onChange={(v) => setBatchId(batchId === v ? "" : v)}
          />
        )}
        <Input label="Full name *" value={form.name} onChangeText={set("name")} autoComplete="name" />
        <Input label="Email *" value={form.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Input label="Phone / WhatsApp *" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
        <Input label="College *" value={form.college} onChangeText={set("college")} />
        <Input label="Course *" value={form.course} onChangeText={set("course")} placeholder="B.E. CSE, BCA, MCA…" />
        <Chips label="Year of study *" options={years.map((y) => ({ value: y, label: y }))} value={form.year} onChange={set("year")} />
        <Chips label="Skill level *" options={SKILL_LEVELS} value={form.skill} onChange={set("skill")} />
        <Chips
          label="Technical interests"
          multi
          options={interestOptions.map((i) => ({ value: i, label: i }))}
          value={interests}
          onChange={(i) => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))}
        />
        <Input label="GitHub profile" value={form.github} onChangeText={set("github")} autoCapitalize="none" placeholder="https://github.com/…" />
        <Input label="What do you want to get out of it?" value={form.motivation} onChangeText={set("motivation")} multiline maxLength={2000} />
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          onPress={() => setAccepted((a) => !a)}
          style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}
        >
          <View
            style={{
              width: 22, height: 22, borderRadius: 6, borderWidth: 2, marginTop: 1,
              borderColor: accepted ? C.brand : C.line, backgroundColor: accepted ? C.brand : C.white,
              alignItems: "center", justifyContent: "center",
            }}
          >
            {accepted && <Text style={{ color: C.white, fontWeight: "800", fontSize: 13 }}>✓</Text>}
          </View>
          <Text style={{ flex: 1, color: C.inkSoft, fontSize: 14, lineHeight: 20 }}>
            I accept the{" "}
            <Text style={{ color: C.brand, fontWeight: "600" }} onPress={() => Linking.openURL("https://zoto.com/programme-terms")}>
              programme terms and refund policy
            </Text>
            . I understand this is training and project experience, not a job, internship or placement guarantee.
          </Text>
        </Pressable>
        <ErrorText error={error} />
        <Button title="Submit application" onPress={submit} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
