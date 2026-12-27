import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { C } from "@/ui/kit";

SplashScreen.preventAutoHideAsync();

function AppStack() {
  const { ready } = useAuth();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerTintColor: C.ink, contentStyle: { backgroundColor: C.canvas }, headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="mentor/[id]" options={{ title: "Mentor" }} />
      <Stack.Screen name="book/[id]" options={{ title: "Book a session" }} />
      <Stack.Screen name="booking/[id]" options={{ title: "Session" }} />
      <Stack.Screen name="login" options={{ title: "Sign in", presentation: "modal" }} />
      <Stack.Screen name="register" options={{ title: "Create account" }} />
      <Stack.Screen name="profile" options={{ title: "Edit profile" }} />
      <Stack.Screen name="manage-mentor/[id]" options={{ title: "Mentor settings" }} />
      <Stack.Screen name="apply" options={{ title: "Apply" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AppStack />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
