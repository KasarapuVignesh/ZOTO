import { router } from "expo-router";
import { useState } from "react";
import { Linking, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { type AppProfile, isStaff } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";
import { Button, C, Card, confirmAsync, ErrorText, Eyebrow, H1, H2, Input, notify, P, Screen } from "@/ui/kit";
import { Avatar, InfoRow } from "@/ui/mentorship";

const ROLE_LABEL: Record<string, string> = {
  student: "Student", mentor: "Mentor", admin: "ZOTO founder", sales: "ZOTO team", delivery: "ZOTO team",
};

export default function Account() {
  const { user } = useAuth();
  if (!user) {
    return (
      <Screen>
        <Eyebrow>Account</Eyebrow>
        <H1>Join ZOTO</H1>
        <P>Students: create a free account to book mentors. Mentors and the ZOTO team: sign in with the login you were given.</P>
        <Button title="Create student account" onPress={() => router.push("/register")} />
        <Button title="Sign in" variant="secondary" onPress={() => router.push("/login")} />
        <Links />
      </Screen>
    );
  }
  return <SignedIn />;
}

function SignedIn() {
  const { user, logout } = useAuth();
  const { data: p, error } = useLoad(() => api<AppProfile>("/app/me"), `me-${user?.id}`);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [delPw, setDelPw] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  if (!user) return null;

  async function changePassword() {
    setBusy("pw");
    setActionError(null);
    try {
      await api("/app/me/password", { method: "POST", body: { current_password: pw.current, new_password: pw.next } });
      setPw({ current: "", next: "" });
      notify("Password changed");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not change password");
    } finally {
      setBusy(null);
    }
  }

  async function deleteAccount() {
    if (!(await confirmAsync("Delete your account?", "Your profile and personal details are removed and open requests cancelled. This can't be undone.", "Delete"))) return;
    setBusy("del");
    setActionError(null);
    try {
      await api("/app/me/delete", { method: "POST", body: { password: delPw } });
      await logout();
      notify("Account deleted");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not delete account");
    } finally {
      setBusy(null);
    }
  }

  const st = p?.student;
  return (
    <Screen>
      <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
        <Avatar name={user.full_name} size={60} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink }}>{user.full_name}</Text>
          <Text style={{ color: C.muted }}>{ROLE_LABEL[user.role] ?? user.role} · {user.email}</Text>
        </View>
      </View>
      <ErrorText error={error} />

      {st && (
        <Card>
          <Eyebrow>Student profile</Eyebrow>
          <InfoRow label="College" value={st.college} />
          <InfoRow label="Course" value={`${st.course} · ${st.year_of_study}`} />
          <InfoRow label="Level" value={st.skill_level} />
          <InfoRow label="Interests" value={st.interests.join(", ")} />
          <InfoRow label="GitHub" value={st.github_url} />
          <InfoRow label="Goals" value={st.goals} />
          <Button title="Edit profile" variant="secondary" onPress={() => router.push("/profile")} />
        </Card>
      )}
      {p?.mentor && (
        <Card>
          <Eyebrow>Mentor profile</Eyebrow>
          <InfoRow label="Title" value={[p.mentor.title, p.mentor.company].filter(Boolean).join(" · ")} />
          <InfoRow label="Expertise" value={p.mentor.expertise.join(", ")} />
          <InfoRow label="Bookings" value={p.mentor.accepting_bookings ? "Open" : "Paused"} />
          <InfoRow label="Your share" value={`${p.mentor.payout_pct}% of each session fee`} />
          <P style={{ fontSize: 13 }}>Session prices are set by ZOTO. Ask the team to change them.</P>
          <Button title="Edit profile" variant="secondary" onPress={() => router.push("/profile")} />
        </Card>
      )}
      {isStaff(user) && (
        <Card>
          <P>Leads, clients, invoices and programme batches are managed in the web console.</P>
          <Button title="Open web console" variant="secondary" onPress={() => Linking.openURL("https://zoto.com/admin")} />
        </Card>
      )}

      <Card>
        <H2>Change password</H2>
        <Input label="Current password" value={pw.current} onChangeText={(v) => setPw((x) => ({ ...x, current: v }))} secureTextEntry />
        <Input label="New password (8+ characters)" value={pw.next} onChangeText={(v) => setPw((x) => ({ ...x, next: v }))} secureTextEntry />
        <Button title="Change password" variant="secondary" onPress={changePassword} loading={busy === "pw"} disabled={!pw.current || pw.next.length < 8} />
      </Card>

      <ErrorText error={actionError} />
      <Button title="Sign out" variant="secondary" onPress={logout} />

      {!isStaff(user) &&
        (showDelete ? (
          <Card>
            <H2>Delete account</H2>
            <P>Enter your password to permanently delete your account and personal data.</P>
            <Input label="Password" value={delPw} onChangeText={setDelPw} secureTextEntry />
            <Button title="Delete my account" variant="danger" onPress={deleteAccount} loading={busy === "del"} disabled={!delPw} />
          </Card>
        ) : (
          <Text style={{ color: C.danger, textAlign: "center" }} onPress={() => setShowDelete(true)} accessibilityRole="button">
            Delete account
          </Text>
        ))}
      <Links />
    </Screen>
  );
}

function Links() {
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Text style={{ color: C.muted, textAlign: "center", fontSize: 13 }} onPress={() => Linking.openURL("https://zoto.com/privacy")}>Privacy policy</Text>
      <Text style={{ color: C.muted, textAlign: "center", fontSize: 13 }} onPress={() => Linking.openURL("https://zoto.com/programme-terms")}>Terms & refund policy</Text>
      <Text style={{ color: C.muted, textAlign: "center", fontSize: 13 }} onPress={() => Linking.openURL("mailto:hello@zoto.com")}>Contact: hello@zoto.com</Text>
      <Text style={{ color: C.muted, textAlign: "center", fontSize: 13 }} onPress={() => Linking.openURL("https://zoto.com/careers#mentor")}>Become a mentor</Text>
    </View>
  );
}
