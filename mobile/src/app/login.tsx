import { type Href, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { useAuth } from "@/lib/auth";
import { isStaff } from "@/lib/types";
import { Button, C, ErrorText, Eyebrow, H1, Input, P, Screen } from "@/ui/kit";

export default function Login() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const user = await login(email, password);
      // Continue to where a student was heading (e.g. booking), otherwise to the home tab for their role.
      if (next && user.role === "student") router.replace(next as Href);
      else router.replace(isStaff(user) ? "/founder" : user.role === "mentor" ? "/requests" : "/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Eyebrow>Welcome back</Eyebrow>
      <H1>Sign in</H1>
      <P>Students, mentors and the ZOTO team all sign in here.</P>
      <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={submit} />
      <ErrorText error={error} />
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
      <Text style={{ color: C.muted, textAlign: "center", marginTop: 8 }}>
        New student?{" "}
        <Text style={{ color: C.brand, fontWeight: "600" }} onPress={() => router.replace({ pathname: "/register", params: next ? { next } : {} })}>
          Create an account
        </Text>
      </Text>
      <P style={{ textAlign: "center", fontSize: 13 }}>
        Mentors: your login is created by ZOTO after onboarding. Forgot your password? Email hello@zoto.com.
      </P>
    </Screen>
  );
}
