import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { MentorAdmin, Programme } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, ErrorText, Eyebrow, H2, Input, Loading, notify, P, Screen } from "@/ui/kit";

type Loaded = { mentor: MentorAdmin | null; services: Programme[] };

export default function MentorSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === "new";
  const { data, error } = useLoad<Loaded>(async () => {
    const [mentors, programmes] = await Promise.all([isNew ? Promise.resolve([]) : api<MentorAdmin[]>("/mentors"), api<Programme[]>("/programmes")]);
    return {
      mentor: isNew ? null : mentors.find((m) => String(m.id) === id) ?? null,
      services: programmes.filter((p) => p.kind === "service" && p.is_active),
    };
  }, `mentor-settings-${id}`);

  if (!data) return <Screen><ErrorText error={error} />{!error && <Loading />}</Screen>;
  if (!isNew && !data.mentor) return <Screen><P>Mentor not found.</P></Screen>;
  return <Form mentor={data.mentor} services={data.services} />;
}

function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.ink, fontWeight: "600" }}>{label}</Text>
          {hint && <Text style={{ color: C.muted, fontSize: 12 }}>{hint}</Text>}
        </View>
        <View style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: value ? C.accent : C.line, padding: 3, alignItems: value ? "flex-end" : "flex-start" }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.white }} />
        </View>
      </View>
    </Pressable>
  );
}

function Form({ mentor, services }: { mentor: MentorAdmin | null; services: Programme[] }) {
  const [f, setF] = useState({
    name: mentor?.name ?? "",
    title: mentor?.title ?? "",
    company: mentor?.company ?? "",
    years: mentor?.years_experience != null ? String(mentor.years_experience) : "",
    expertise: mentor?.expertise.join(", ") ?? "",
    bio: mentor?.bio ?? "",
    linkedin_url: mentor?.linkedin_url ?? "",
    photo_url: mentor?.photo_url ?? "",
    email: mentor?.email ?? "",
    payout: String(mentor?.payout_pct ?? 60),
  });
  const [isPublic, setPublic] = useState(mentor?.is_public ?? false);
  const [active, setActive] = useState(mentor?.is_active ?? true);
  const [accepting, setAccepting] = useState(mentor?.accepting_bookings ?? true);
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(mentor?.prices ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const [login, setLogin] = useState({ email: mentor?.account_email ?? mentor?.email ?? "", password: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const payout = Number(f.payout);

  async function save() {
    setBusy("save");
    setError(null);
    const body = {
      name: f.name.trim(),
      title: f.title.trim() || null,
      company: f.company.trim() || null,
      years_experience: f.years ? Number(f.years) : null,
      expertise: f.expertise.split(",").map((x) => x.trim()).filter(Boolean),
      bio: f.bio.trim(),
      linkedin_url: f.linkedin_url.trim() || null,
      photo_url: f.photo_url.trim() || null,
      email: f.email.trim() || null,
      availability: mentor?.availability ?? null,
      is_public: isPublic,
      is_active: active,
      accepting_bookings: accepting,
      payout_pct: payout,
      prices: Object.fromEntries(Object.entries(prices).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, Number(v)])),
    };
    try {
      if (mentor) await api(`/mentors/${mentor.id}`, { method: "PUT", body });
      else {
        const created = await api<MentorAdmin>("/mentors", { method: "POST", body });
        router.replace({ pathname: "/manage-mentor/[id]", params: { id: String(created.id) } });
        return;
      }
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(null);
    }
  }

  async function saveLogin() {
    if (!mentor) return;
    setBusy("login");
    setError(null);
    try {
      await api(`/mentors/${mentor.id}/account`, { method: "POST", body: login });
      notify("Login saved", `Share these with ${mentor.name}:\n${login.email}\n${login.password}\nAsk them to change the password after signing in.`);
      setLogin((l) => ({ ...l, password: "" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save login");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Eyebrow>{mentor ? "Edit mentor" : "New mentor"}</Eyebrow>
      <Card>
        <H2>Prices & share</H2>
        <P>Leave a price empty to use the standard price.</P>
        {services.map((svc) => (
          <Input
            key={svc.slug}
            label={`${svc.name} (standard ${formatINR(svc.price_inr)})`}
            value={prices[svc.slug] ?? ""}
            onChangeText={(v) => setPrices((p) => ({ ...p, [svc.slug]: v.replace(/[^0-9]/g, "") }))}
            keyboardType="number-pad"
            placeholder={String(svc.price_inr)}
          />
        ))}
        <Input label="Mentor's share of each fee (%)" value={f.payout} onChangeText={(v) => set("payout")(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" />
        {payout >= 0 && payout <= 100 && services[0] && (
          <Text style={{ color: C.muted, fontSize: 12 }}>
            e.g. {services[0].name}: mentor gets {formatINR(Math.round((Number(prices[services[0].slug] || services[0].price_inr) * payout) / 100))}, ZOTO keeps{" "}
            {formatINR(Math.round((Number(prices[services[0].slug] || services[0].price_inr) * (100 - payout)) / 100))}
          </Text>
        )}
      </Card>

      <Card>
        <H2>Visibility</H2>
        <Toggle label="Listed in the app" value={isPublic} onChange={setPublic} hint="Only list genuine, verified mentors." />
        <Toggle label="Accepting bookings" value={accepting} onChange={setAccepting} />
        <Toggle label="Active" value={active} onChange={setActive} hint="Inactive mentors can't sign in to their mentor screens." />
      </Card>

      <Card>
        <H2>Profile</H2>
        <Input label="Name" value={f.name} onChangeText={set("name")} />
        <Input label="Job title" value={f.title} onChangeText={set("title")} />
        <Input label="Company" value={f.company} onChangeText={set("company")} />
        <Input label="Years of experience" value={f.years} onChangeText={set("years")} keyboardType="number-pad" />
        <Input label="Expertise (comma separated)" value={f.expertise} onChangeText={set("expertise")} />
        <Input label="Bio" value={f.bio} onChangeText={set("bio")} multiline />
        <Input label="LinkedIn URL" value={f.linkedin_url} onChangeText={set("linkedin_url")} autoCapitalize="none" keyboardType="url" />
        <Input label="Photo URL" value={f.photo_url} onChangeText={set("photo_url")} autoCapitalize="none" keyboardType="url" />
        <Input label="Contact email (internal)" value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" />
      </Card>

      <ErrorText error={error} />
      <Button title={mentor ? "Save mentor" : "Create mentor"} onPress={save} loading={busy === "save"} disabled={!f.name.trim() || !(payout >= 0 && payout <= 100)} />

      {mentor && (
        <Card>
          <H2>App login</H2>
          <P>{mentor.account_email ? `Current login: ${mentor.account_email}. Set a new password to reset it.` : "Create a login so this mentor can manage requests and times in the app."}</P>
          <Input label="Login email" value={login.email} onChangeText={(v) => setLogin((l) => ({ ...l, email: v }))} autoCapitalize="none" keyboardType="email-address" />
          <Input label="Temporary password (8+ characters)" value={login.password} onChangeText={(v) => setLogin((l) => ({ ...l, password: v }))} autoCapitalize="none" />
          <Button
            title={mentor.account_email ? "Reset login" : "Create login"}
            variant="secondary"
            onPress={saveLogin}
            loading={busy === "login"}
            disabled={!login.email || login.password.length < 8}
          />
        </Card>
      )}
    </Screen>
  );
}
