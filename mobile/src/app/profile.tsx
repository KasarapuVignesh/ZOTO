import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SKILL_LEVELS, STUDENT_INTERESTS, STUDENT_YEARS } from "@/lib/format";
import type { AppProfile } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Chips, ErrorText, Input, Loading, Screen } from "@/ui/kit";

export default function EditProfile() {
  const { user } = useAuth();
  const { data, error } = useLoad(() => api<AppProfile>("/app/me"), `profile-${user?.id}`);
  if (!data) return <Screen><ErrorText error={error} />{!error && <Loading />}</Screen>;
  return data.mentor ? <MentorForm p={data} /> : <StudentForm p={data} />;
}

function useSave() {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(body: unknown) {
    setBusy(true);
    setError(null);
    try {
      const p = await api<AppProfile>("/app/me", { method: "PATCH", body });
      setUser(p.user);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }
  return { save, busy, error };
}

function StudentForm({ p }: { p: AppProfile }) {
  const st = p.student!;
  const [name, setName] = useState(p.user.full_name);
  const [phone, setPhone] = useState(p.user.phone ?? "");
  const [f, setF] = useState({
    college: st.college, course: st.course, year_of_study: st.year_of_study, skill_level: st.skill_level,
    github_url: st.github_url ?? "", linkedin_url: st.linkedin_url ?? "", goals: st.goals ?? "",
  });
  const [interests, setInterests] = useState<string[]>(st.interests);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const { save, busy, error } = useSave();

  return (
    <Screen>
      <Input label="Full name" value={name} onChangeText={setName} />
      <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Input label="College" value={f.college} onChangeText={set("college")} />
      <Input label="Course" value={f.course} onChangeText={set("course")} />
      <Chips label="Year" options={STUDENT_YEARS.map((y) => ({ value: y, label: y }))} value={f.year_of_study} onChange={set("year_of_study")} />
      <Chips label="Level" options={SKILL_LEVELS} value={f.skill_level} onChange={set("skill_level")} />
      <Chips
        label="Interested in"
        multi
        options={STUDENT_INTERESTS.map((i) => ({ value: i, label: i }))}
        value={interests}
        onChange={(v) => setInterests((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))}
      />
      <Input label="GitHub" value={f.github_url} onChangeText={set("github_url")} autoCapitalize="none" keyboardType="url" />
      <Input label="LinkedIn" value={f.linkedin_url} onChangeText={set("linkedin_url")} autoCapitalize="none" keyboardType="url" />
      <Input label="Goals" value={f.goals} onChangeText={set("goals")} multiline />
      <ErrorText error={error} />
      <Button
        title="Save"
        loading={busy}
        onPress={() =>
          save({
            full_name: name.trim(),
            phone: phone.trim() || null,
            student: { ...f, interests, github_url: f.github_url.trim() || null, linkedin_url: f.linkedin_url.trim() || null, goals: f.goals.trim() || null },
          })
        }
      />
    </Screen>
  );
}

function MentorForm({ p }: { p: AppProfile }) {
  const m = p.mentor!;
  const [name, setName] = useState(p.user.full_name);
  const [f, setF] = useState({
    title: m.title ?? "", company: m.company ?? "", years: m.years_experience != null ? String(m.years_experience) : "",
    expertise: m.expertise.join(", "), bio: m.bio, linkedin_url: m.linkedin_url ?? "",
  });
  const [open, setOpen] = useState(m.accepting_bookings);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const { save, busy, error } = useSave();

  return (
    <Screen>
      <Input label="Name shown to students" value={name} onChangeText={setName} />
      <Input label="Job title" value={f.title} onChangeText={set("title")} />
      <Input label="Company" value={f.company} onChangeText={set("company")} />
      <Input label="Years of experience" value={f.years} onChangeText={set("years")} keyboardType="number-pad" />
      <Input label="Expertise (comma separated)" value={f.expertise} onChangeText={set("expertise")} placeholder="Backend, System design, Interviews" />
      <Input label="About you" value={f.bio} onChangeText={set("bio")} multiline maxLength={3000} />
      <Input label="LinkedIn URL" value={f.linkedin_url} onChangeText={set("linkedin_url")} autoCapitalize="none" keyboardType="url" />
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="switch" accessibilityState={{ checked: open }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 }}>
          <Text style={{ color: C.ink, fontWeight: "600", flex: 1 }}>Accepting new bookings</Text>
          <View style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: open ? C.accent : C.line, padding: 3, alignItems: open ? "flex-end" : "flex-start" }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.white }} />
          </View>
        </View>
      </Pressable>
      <ErrorText error={error} />
      <Button
        title="Save"
        loading={busy}
        onPress={() =>
          save({
            full_name: name.trim(),
            mentor: {
              title: f.title.trim() || null,
              company: f.company.trim() || null,
              years_experience: f.years ? Number(f.years) : null,
              expertise: f.expertise.split(",").map((x) => x.trim()).filter(Boolean),
              bio: f.bio.trim(),
              linkedin_url: f.linkedin_url.trim() || null,
              accepting_bookings: open,
            },
          })
        }
      />
    </Screen>
  );
}
