import { useAuth } from '@/auth/AuthContext';
import { Button, Text, View } from 'react-native';

export default function Home() {
  const { logout } = useAuth();
  return (
    <View style={{ flex:1, alignItems:'center', justifyContent:'center', gap:12 }}>
      <Text style={{ fontSize:18 }}>¡Bienvenido a ams_mobile! 🐶</Text>
      <Button title="Cerrar sesión" onPress={logout} />
    </View>
  );
}