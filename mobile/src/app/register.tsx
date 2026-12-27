import { type Href, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { SKILL_LEVELS, STUDENT_INTERESTS, STUDENT_YEARS } from "@/lib/format";
import { Button, C, Chips, ErrorText, Eyebrow, H1, Input, P, Screen } from "@/ui/kit";

export default function Register() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { register } = useAuth();
  const [f, setF] = useState({
    full_name: "", email: "", phone: "", password: "", college: "", course: "", year_of_study: "",
    skill_level: "beginner", github_url: "", goals: "",
  });
  const [interests, setInterests] = useState<string[]>([]);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const ready =
    f.full_name.trim().length >= 2 && /\S+@\S+\.\S+/.test(f.email) && f.phone.trim().length >= 8 && f.password.length >= 8 &&
    f.college.trim().length >= 2 && f.course.trim().length >= 2 && f.year_of_study && terms;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await register({
        ...f,
        github_url: f.github_url.trim() || null,
        goals: f.goals.trim() || null,
        interests,
        accept_terms: terms,
      });
      if (next) router.replace(next as Href);
      else router.replace("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create your account");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Eyebrow>For students</Eyebrow>
      <H1>Create your account</H1>
      <P>Free to join. Book sessions with industry mentors and track your progress.</P>

      <Input label="Full name" value={f.full_name} onChangeText={set("full_name")} autoComplete="name" />
      <Input label="Email" value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Input label="Phone (WhatsApp)" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" />
      <Input label="Password (8+ characters)" value={f.password} onChangeText={set("password")} secureTextEntry autoComplete="new-password" />

      <Input label="College" value={f.college} onChangeText={set("college")} />
      <Input label="Course" value={f.course} onChangeText={set("course")} placeholder="e.g. B.Tech CSE, BCA, MCA" />
      <Chips label="Year" options={STUDENT_YEARS.map((y) => ({ value: y, label: y }))} value={f.year_of_study} onChange={set("year_of_study")} />
      <Chips label="Your level" options={SKILL_LEVELS} value={f.skill_level} onChange={set("skill_level")} />
      <Chips
        label="Interested in"
        multi
        options={STUDENT_INTERESTS.map((i) => ({ value: i, label: i }))}
        value={interests}
        onChange={(v) => setInterests((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
      />
      <Input label="GitHub (optional)" value={f.github_url} onChangeText={set("github_url")} autoCapitalize="none" keyboardType="url" />
      <Input label="What do you want to get better at? (optional)" value={f.goals} onChangeText={set("goals")} multiline />

      <Pressable
        onPress={() => setTerms((t) => !t)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: terms }}
        style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}
      >
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: terms ? C.brand : C.line, backgroundColor: terms ? C.brand : C.white, alignItems: "center", justifyContent: "center", marginTop: 1 }}>
          {terms && <Text style={{ color: C.white, fontWeight: "800", fontSize: 13 }}>✓</Text>}
        </View>
        <Text style={{ flex: 1, color: C.inkSoft, fontSize: 14, lineHeight: 20 }}>
          I agree to the{" "}
          <Text style={{ color: C.brand }} onPress={() => Linking.openURL("https://zoto.com/programme-terms")}>terms</Text> and{" "}
          <Text style={{ color: C.brand }} onPress={() => Linking.openURL("https://zoto.com/privacy")}>privacy policy</Text>. I understand mentoring is
          guidance, not a job or internship guarantee.
        </Text>
      </Pressable>

      <ErrorText error={error} />
      <Button title="Create account" onPress={submit} loading={busy} disabled={!ready} />
      <Text style={{ color: C.muted, textAlign: "center" }}>
        Already have an account?{" "}
        <Text style={{ color: C.brand, fontWeight: "600" }} onPress={() => router.replace({ pathname: "/login", params: next ? { next } : {} })}>
          Sign in
        </Text>
      </Text>
    </Screen>
  );
}
