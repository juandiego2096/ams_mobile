import dayjs from 'dayjs';
import { useMemo } from 'react';
import { Image, View } from 'react-native';
import { Button, Divider, Text } from 'react-native-paper';
import { fileUrl } from '../adapters';
import type { Animal } from '../types';

export default function AnimalRow({
  a, canEdit, onDetail, onEdit,
}: { a: Animal; canEdit: boolean; onDetail: () => void; onEdit: () => void }) {

  const ageDays = useMemo(() => dayjs().diff(dayjs(a.birthDate), 'day'), [a.birthDate]);
  const created  = useMemo(() => dayjs(a.creationDate).format('DD-MM-YYYY'), [a.creationDate]);

  // 1) portada de la raza si existe; 2) si no, primera foto del animal; 3) placeholder
  const coverUri = a.breed?.picture?.id ? fileUrl(a.breed.picture) : fileUrl(a.pictures?.[0]);

  return (
    <>
      <View style={{ paddingVertical: 10, paddingHorizontal: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={{ uri: coverUri }} style={{ width: 40, height: 40, borderRadius: 6 }} />
          <View style={{ flex: 1 }}>
            <Text variant="titleSmall">{a.breed?.name}</Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>
              {a.specie?.name ?? '—'} • {a.color?.name ?? '—'} • {a.gender ?? '—'}
            </Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>
              {`${ageDays} días`} {created ? `• ${created}` : ''}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <Button mode="outlined" compact onPress={onDetail}>Detalle</Button>
          {canEdit && <Button mode="contained-tonal" compact onPress={onEdit}>Editar</Button>}
        </View>
      </View>
      <Divider />
    </>
  );
}