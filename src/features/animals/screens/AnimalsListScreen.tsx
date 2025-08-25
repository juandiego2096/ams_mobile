import { useAuth } from '@/auth/AuthContext';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { ActivityIndicator, Appbar, Button, Chip, List, Text } from 'react-native-paper';
import AnimalRow from '../components/AnimalRow';
import { useAvailablesGroupByBreed } from '../hooks/useAvailables';
import type { Animal } from '../types';

const ADMIN = 'ADMIN';

export default function AnimalsListScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const isAdmin = session?.userRole === ADMIN;
  const companyId = session?.companyId;

  const { data, isLoading, isError, refetch } = useAvailablesGroupByBreed(companyId);
  const groups = useMemo(() => (data ?? []), [data]);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const onCreate = () => router.push({ pathname: '/(app)/animals/create' } as any);
  const onDetail = (id: string) => router.push({ pathname: '/(app)/animals/[id]', params: { id } } as any);
  const onEdit   = (id: string) => router.push({ pathname: '/(app)/animals/edit/[id]', params: { id } } as any);

  if (isLoading) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', gap:10 }}>
        <Text>Ups, no pudimos cargar los disponibles.</Text>
        <Button mode="contained" onPress={() => refetch()}>Reintentar</Button>
      </View>
    );
  }

  return (
    <View style={{ flex:1 }}>
      <Appbar.Header>
        <Appbar.Content title="Disponibles" />
        {isAdmin && <Appbar.Action icon="plus" onPress={onCreate} />}
      </Appbar.Header>

      {/* 👇 FlatList es el ÚNICO contenedor con scroll */}
      <FlatList
        data={groups}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24 }}
        renderItem={({ item: group }) => (
          <List.Accordion
            title={group.name}
            left={(props) => <List.Icon {...props} icon="dog" />}
            expanded={expandedId === group.id}
            onPress={() => setExpandedId(expandedId === group.id ? null : group.id)}
            right={() => (
              <Chip compact style={{ alignSelf: 'center', marginRight: 8 }}>
                {group.animals?.length ?? 0}
              </Chip>
            )}
            style={{ backgroundColor: 'white', borderRadius: 8, marginTop: 10 }}
          >
            {/* Lista interna SIN scroll propio */}
            <FlatList
              data={group.animals ?? []}
              keyExtractor={(a: Animal) => a.id}
              renderItem={({ item: a }) => (
                <AnimalRow
                  a={a}
                  canEdit={isAdmin}
                  onDetail={() => onDetail(a.id)}
                  onEdit={() => onEdit(a.id)}
                />
              )}
              scrollEnabled={false}   // <- importante: evita scroll anidado
              ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#eee' }} />}
            />
          </List.Accordion>
        )}
        initialNumToRender={6}
        windowSize={10}
        removeClippedSubviews
      />
    </View>
  );
}