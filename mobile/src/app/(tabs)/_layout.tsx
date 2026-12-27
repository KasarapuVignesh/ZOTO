import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { useAuth } from "@/lib/auth";
import { isStaff } from "@/lib/types";
import { C } from "@/ui/kit";

type IconName = keyof typeof Ionicons.glyphMap;

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={typeof color === "string" ? color : C.muted} size={size} />;
  };

/**
 * One app, three experiences:
 * - students (and guests browsing before sign-up): find mentors, programmes, their sessions
 * - mentors: requests & upcoming sessions, their open times
 * - ZOTO team: overview, all sessions, mentor prices
 */
export default function TabsLayout() {
  const { user } = useAuth();
  const staff = isStaff(user);
  const mentor = user?.role === "mentor";
  const student = !staff && !mentor;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { borderTopColor: C.line },
      }}
    >
      <Tabs.Protected guard={student}>
        <Tabs.Screen name="index" options={{ title: "Mentors", tabBarIcon: icon("people-outline") }} />
        <Tabs.Screen name="programmes" options={{ title: "Programmes", tabBarIcon: icon("school-outline") }} />
        <Tabs.Screen name="sessions" options={{ title: "My sessions", tabBarIcon: icon("calendar-outline") }} />
      </Tabs.Protected>
      <Tabs.Protected guard={mentor}>
        <Tabs.Screen name="requests" options={{ title: "Sessions", tabBarIcon: icon("calendar-outline") }} />
        <Tabs.Screen name="availability" options={{ title: "Availability", tabBarIcon: icon("time-outline") }} />
      </Tabs.Protected>
      <Tabs.Protected guard={staff}>
        <Tabs.Screen name="founder" options={{ title: "Overview", tabBarIcon: icon("stats-chart-outline") }} />
        <Tabs.Screen name="manage" options={{ title: "Sessions", tabBarIcon: icon("calendar-outline") }} />
        <Tabs.Screen name="mentors" options={{ title: "Mentors", tabBarIcon: icon("people-outline") }} />
      </Tabs.Protected>
      <Tabs.Screen name="account" options={{ title: "Account", tabBarIcon: icon("person-circle-outline") }} />
    </Tabs>
  );
}
