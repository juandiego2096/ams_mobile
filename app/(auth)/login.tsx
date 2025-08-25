import { useAuth } from '@/auth/AuthContext';
import { LoginInput, loginSchema } from '@/features/auth/schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const { register, setValue, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { username: '', password: '' }});

  const onSubmit = handleSubmit(async (values) => { 
    try {
      await login(values.username, values.password); 
      router.replace('/(app)');
    } catch (err) {
      console.error(err);
      // aquí puedes mostrar un Snackbar o Dialog de error
    }
  });

  return (
    <View style={{ flex:1, padding:24, justifyContent:'center', gap:12 }}>
      <Text variant="headlineMedium">Iniciar sesión</Text>
      <TextInput label="Username" autoCapitalize="none"
        onChangeText={(v) => setValue('username', v, { shouldValidate: true })}
      />
      {errors.username && <HelperText type="error">{errors.username.message}</HelperText>}

      <TextInput label="Password" secureTextEntry
        onChangeText={(v) => setValue('password', v, { shouldValidate: true })}
      />
      {errors.password && <HelperText type="error">{errors.password.message}</HelperText>}

      <Button mode="contained" loading={isSubmitting} onPress={onSubmit}>Entrar</Button>
    </View>
  );
}