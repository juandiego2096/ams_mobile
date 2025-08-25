import { useAuth } from '@/auth/AuthContext';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function AppLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Detalles/edición fuera de tabs */}
      <Stack.Screen name="animals/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="animals/edit/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="animals/create" options={{ headerShown: false }} />
    </Stack>
  );
}