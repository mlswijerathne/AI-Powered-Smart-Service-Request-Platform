import { Tabs } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AlertProvider } from '../src/components/AlertProvider';

const qc = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={qc}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AlertProvider>
          <Tabs
            screenOptions={{
              headerStyle: { backgroundColor: '#2563eb' },
              headerTintColor: '#fff',
              headerTitleStyle: { fontWeight: '700' },
              tabBarActiveTintColor: '#2563eb',
              tabBarInactiveTintColor: '#9ca3af',
            }}
          >
            <Tabs.Screen
              name="index"
              options={{ title: 'Dashboard', tabBarLabel: 'Dashboard' }}
            />
            <Tabs.Screen
              name="requests"
              options={{ title: 'Requests', tabBarLabel: 'Requests' }}
            />
            <Tabs.Screen
              name="chat"
              options={{ title: 'AI Chat', tabBarLabel: 'AI Chat' }}
            />
            <Tabs.Screen
              name="new-request"
              options={{ title: 'New Request', tabBarLabel: 'New' }}
            />
          </Tabs>
        </AlertProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
