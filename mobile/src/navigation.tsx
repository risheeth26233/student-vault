import { createContext, useContext, useMemo, useState } from 'react';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { tokenCache } from '@clerk/expo/token-cache';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, Text, useColorScheme, View } from 'react-native';
import { Stack, Tabs } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createApi, type Request } from './api';
import { Action, Busy, Card, Copy, Heading, Theme, dark, light, useTheme } from './ui';

const apiOrigin = process.env.EXPO_PUBLIC_API_URL || 'https://student-vault-467y.onrender.com';
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const tabs = [
  ['index', 'Home', 'home-outline'], ['vault', 'Vault', 'folder-outline'], ['planner', 'Planner', 'calendar-outline'],
  ['insights', 'Insights', 'analytics-outline'], ['profile', 'Profile', 'person-circle-outline'],
] as const;
const Api = createContext<Request | null>(null);
export function useApi() {
  const api = useContext(Api);
  if (!api) throw new Error('Workspace API is unavailable.');
  return api;
}

export default function App() {
  const night = useColorScheme() === 'dark';
  return <SafeAreaProvider><Theme.Provider value={night ? dark : light}>
    <StatusBar style={night ? 'light' : 'dark'} />
    {publishableKey ? <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><Gate /></ClerkProvider>
      : <Welcome><Copy error>Account access is unavailable in this build. Set the Clerk publishable key and rebuild.</Copy></Welcome>}
  </Theme.Provider></SafeAreaProvider>;
}

function Welcome({ children }: { children: React.ReactNode }) {
  const c = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 18, padding: 24 }}>
      <View style={{ width: 62, height: 62, borderRadius: 19, backgroundColor: c.accent, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: c.onAccent, fontWeight: '900', fontSize: 34 }}>S</Text>
      </View>
      <Heading>Student-Vault</Heading>
      <Copy muted>Keep classes, deadlines, and study materials together.</Copy>
      <Card title="Your academic workspace">{children}</Card>
    </ScrollView>
  </SafeAreaView>;
}

function Gate() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  if (!isLoaded) return <Welcome><Busy /></Welcome>;
  return <Stack screenOptions={{ headerShown: false }}>
    <Stack.Protected guard={Boolean(isSignedIn && userId)}><Stack.Screen name="(workspace)" /></Stack.Protected>
    <Stack.Protected guard={!isSignedIn}><Stack.Screen name="sign-in" /></Stack.Protected>
  </Stack>;
}

export function SignIn() {
  const { startHostedAuth } = useHostedAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function open(mode: 'sign-in' | 'sign-up') {
    setPending(true);
    setError('');
    try { await startHostedAuth({ mode }); }
    catch { setError('Could not open account access. Check your connection and try again.'); }
    finally { setPending(false); }
  }
  return <Welcome>
    {error && <Copy error>{error}</Copy>}
    <Action title="Sign in" onPress={() => void open('sign-in')} disabled={pending} />
    <Action title="Create an account" onPress={() => void open('sign-up')} disabled={pending} secondary />
  </Welcome>;
}

export function Workspace() {
  const { getToken, userId } = useAuth();
  const c = useTheme();
  const [configError, api] = useMemo(() => {
    try { return [false, createApi(apiOrigin, getToken)] as const; }
    catch { return [true, null] as const; }
  }, [getToken]);

  if (configError || !api) return <Welcome><Copy error>The configured service URL must be an HTTPS origin.</Copy></Welcome>;
  return <Api.Provider key={userId} value={api}><Tabs backBehavior="initialRoute" screenOptions={{
    headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted,
    tabBarStyle: { backgroundColor: c.surface, borderColor: c.border }, sceneStyle: { backgroundColor: c.background },
  }}>{tabs.map(([route, label, icon]) => <Tabs.Screen key={route} name={route} options={{ title: label, tabBarIcon: ({ color, size }) => <Ionicons name={icon} size={size} color={String(color ?? c.accent)} /> }} />)}</Tabs></Api.Provider>;
}

export function Screen({ children }: { children: React.ReactNode }) {
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: 18, gap: 14 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  </SafeAreaView>;
}
