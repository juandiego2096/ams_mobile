import dayjs from 'dayjs';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  Portal,
  Snackbar,
  Text, TextInput
} from 'react-native-paper';

import { useAuth } from '@/auth/AuthContext';
import { uploadImageAsync } from '@/services/upload';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import ImageView from 'react-native-image-viewing';
import { fileUrl, getExtFromFilename, safeExt } from '../adapters';
import { TxPayload, useAnimal, useCreateReservation, useCreateSale } from '../hooks/useAnimal';

const SELLER = 'SELLER';

export default function AnimalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const companyId = session?.companyId!;
  const isSeller = session?.userRole === SELLER;

  const { data: animal, isLoading, isError, refetch } = useAnimal(companyId, id);

  // UI state
  const [snack, setSnack] = useState<string | null>(null);

  // --------- Modales (Reserva / Venta)
  const [showReserve, setShowReserve] = useState(false);
  const [showSell, setShowSell] = useState(false);

  const [reserveTotal, setReserveTotal] = useState<string>('');
  const [reserveDetails, setReserveDetails] = useState<string>('');
  const [reserveFiles, setReserveFiles] = useState<string[]>([]);

  const [sellTotal, setSellTotal] = useState<string>('');
  const [sellDetails, setSellDetails] = useState<string>('');
  const [sellFiles, setSellFiles] = useState<string[]>([]);

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const reserveMutation = useCreateReservation(companyId);
  const sellMutation = useCreateSale(companyId);

  const ageDays = useMemo(
    () => animal?.birthDate ? dayjs().diff(dayjs(animal.birthDate), 'day') : undefined,
    [animal?.birthDate]
  );

  const createdAt = useMemo(
    () => animal?.creationDate ? dayjs(animal.creationDate).format('DD-MM-YYYY') : '',
    [animal?.creationDate]
  );

  const pictureItems = useMemo(() => {
    if (!animal) return [] as { uri: string; filename?: string; ext: string }[];
    const items: { uri: string; filename?: string; ext: string }[] = [];

    if (animal.breed?.picture) {
      const uri = fileUrl(animal.breed.picture);
      const ext = safeExt(getExtFromFilename(animal.breed.picture.filename));
      items.push({ uri, filename: animal.breed.picture.filename, ext });
    }
    for (const f of animal.pictures ?? []) {
      const uri = fileUrl(f);
      const ext = safeExt(getExtFromFilename(f.filename));
      items.push({ uri, filename: f.filename, ext });
    }

    // deduplicar por uri
    const seen = new Set<string>();
    const unique: { uri: string; filename?: string; ext: string }[] = [];
    for (const it of items) {
      if (!seen.has(it.uri)) {
        seen.add(it.uri);
        unique.push(it);
      }
    }
    return unique;
  }, [animal]);

  const pickAndUpload = async (kind: 'reserve' | 'sell') => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      selectionLimit: 0,
      quality: 0.8,
    });
    if (res.canceled) return;
    const ids: string[] = [];
    for (const a of res.assets) {
      const id = await uploadImageAsync(a.uri, companyId);
      ids.push(id);
    }
    if (kind === 'reserve') setReserveFiles(prev => [...prev, ...ids]);
    else setSellFiles(prev => [...prev, ...ids]);
  };

  const validateTx = (total: string, details: string, files: string[]) => {
    if (!details?.trim()) return 'El campo detalles es obligatorio';
    if (!files?.length) return 'Debes cargar archivos';
    if (!total?.trim() || Number(total) <= 0) return 'Total inválido';
    return null;
  };

  const submitTx = async (kind: 'reserve' | 'sell') => {
    if (!animal) return;
    const total = kind === 'reserve' ? reserveTotal : sellTotal;
    const details = kind === 'reserve' ? reserveDetails : sellDetails;
    const files = kind === 'reserve' ? reserveFiles : sellFiles;

    const err = validateTx(total, details, files);
    if (err) return setSnack(err);

    const payload: TxPayload = {
      totalTransaction: Number(total),
      details,
      pictures: files,
      animalId: animal.id,
    };

    try {
      if (kind === 'reserve') {
        await reserveMutation.mutateAsync(payload);
        setShowReserve(false);
      } else {
        await sellMutation.mutateAsync(payload);
        setShowSell(false);
      }
      setSnack('Operación realizada');
      refetch();
    } catch (e: any) {
      setSnack(e?.message ?? 'Error en la operación');
    }
  };

  const saveCurrentImage = async () => {
    try {
      const it = pictureItems[viewerIndex];
      if (!it?.uri) return;

      // permiso
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        setSnack('Permiso denegado para acceder a la galería');
        return;
      }

      // descargar con el filename (ya con extensión) hacia cache
      const baseName = it.filename ? it.filename.replace(/\.[^/.]+$/, '') : `photo-${Date.now()}.${it.ext || 'jpg'}`;
      const filename = baseName.includes('.') ? baseName : `${baseName}.${it.ext || 'jpg'}`;
      const tempPath = FileSystem.cacheDirectory + filename;

      const dl = await FileSystem.downloadAsync(it.uri, tempPath);
      if (!dl?.uri) {
        setSnack('No se pudo descargar la imagen');
        return;
      }

      await MediaLibrary.saveToLibraryAsync(dl.uri);

      // feedback visible sobre overlays:
      if (Platform.OS === 'android') {
        ToastAndroid.show('Imagen guardada en tu galería', ToastAndroid.SHORT);
      } else {
        Alert.alert('Listo', 'Imagen guardada en tu galería');
      }

      // adicional: también mantenemos el snackbar por consistencia
      setSnack('Imagen guardada en tu galería');

      // opcional: cerrar visor tras guardar
      // setViewerOpen(false);
    } catch (e: any) {
      const msg = e?.message ?? 'No se pudo guardar la imagen';
      console.error(e);
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Error', msg);
      }
      setSnack(msg);
    }
  };

  if (isLoading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}><ActivityIndicator /></View>;
  if (isError || !animal) return (
    <View style={{ flex:1, alignItems:'center', justifyContent:'center', gap:10 }}>
      <Text>No se pudo cargar el animal.</Text>
      <Button mode="contained" onPress={() => refetch()}>Reintentar</Button>
    </View>
  );

  const canShowActions =
    isSeller && animal.status === 1 && !animal.transactionPending;

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Detalle Disponible" />
        {canShowActions && (
          <>
            <Appbar.Action icon="bookmark-plus" onPress={() => setShowReserve(true)} />
            <Appbar.Action icon="cash" onPress={() => setShowSell(true)} />
          </>
        )}
      </Appbar.Header>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {/* Aviso de transacción pendiente */}
        {animal.status === 1 && animal.transactionPending && (
          <Chip icon="alert" style={{ alignSelf: 'flex-end' }} compact>
            Este animal tiene una reserva/venta pendiente
          </Chip>
        )}

        {/* Ficha sólo-lectura */}
        <Card>
          <Card.Content>
            <View style={{ gap: 12 }}>
              <TextInput label="Identificación" value={animal.id} disabled />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TextInput style={{ flex:1 }} label="Especie" value={animal.specie?.name ?? ''} disabled />
                <TextInput style={{ flex:1 }} label="Raza"    value={animal.breed?.name ?? ''} disabled />
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TextInput style={{ flex:1 }} label="Precio" value={String(animal.price)} disabled />
                <TextInput style={{ flex:1 }} label="Color"  value={animal.color?.name ?? ''} disabled />
                <TextInput style={{ flex:1 }} label="Sexo"   value={animal.gender ?? ''} disabled />
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TextInput style={{ flex:1 }} label="Fecha Nacimiento" value={dayjs(animal.birthDate).format('DD-MM-YYYY')} disabled />
                <TextInput style={{ flex:1 }} label="Edad" value={ageDays != null ? `${ageDays} días` : ''} disabled />
                <TextInput style={{ flex:1 }} label="Fecha Creación" value={createdAt} disabled />
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Galería */}
        <Card>
          <Card.Content>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {pictureItems.map((it, idx) => (
                <Pressable key={it.uri} onPress={() => { setViewerIndex(idx); setViewerOpen(true); }}>
                  <Image source={{ uri: it.uri }} style={{ width: 120, height: 120, borderRadius: 8 }} />
                </Pressable>
              ))}
            </View>
          </Card.Content>
        </Card>
      </ScrollView>

      <ImageView
        images={pictureItems.map(u => ({ uri: u.uri }))} // array de { uri }
        imageIndex={viewerIndex}
        visible={viewerOpen}
        onRequestClose={() => setViewerOpen(false)}
        // Renderizamos un pequeño footer con botones
        FooterComponent={({ imageIndex }) => (
          <View style={{
            padding: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <Button mode="outlined" onPress={() => setViewerOpen(false)}>Cerrar</Button>
            <Button mode="contained" onPress={saveCurrentImage} icon="download">Descargar</Button>
          </View>
        )}
      />

      {/* Modal Reservar */}
      <Portal>
        <Dialog visible={showReserve} onDismiss={() => setShowReserve(false)}>
          <Dialog.Title>Reservar</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Total"
              value={reserveTotal}
              onChangeText={(t) => setReserveTotal(t.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              style={{ marginBottom: 8 }}
            />
            <TextInput
              label="Detalles"
              value={reserveDetails}
              onChangeText={setReserveDetails}
              multiline
              numberOfLines={5}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Button onPress={() => pickAndUpload('reserve')} icon="upload">Añadir archivos</Button>
              <HelperText type={reserveFiles.length ? 'info' : 'error'}>
                {reserveFiles.length ? `${reserveFiles.length} archivo(s) añadidos` : 'Debes adjuntar archivos'}
              </HelperText>
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowReserve(false)}>Cancelar</Button>
            <Button loading={reserveMutation.isPending} onPress={() => submitTx('reserve')}>Aceptar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Modal Vender */}
      <Portal>
        <Dialog visible={showSell} onDismiss={() => setShowSell(false)}>
          <Dialog.Title>Vender</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Total"
              value={sellTotal}
              onChangeText={(t) => setSellTotal(t.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              style={{ marginBottom: 8 }}
            />
            <TextInput
              label="Detalles"
              value={sellDetails}
              onChangeText={setSellDetails}
              multiline
              numberOfLines={5}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Button onPress={() => pickAndUpload('sell')} icon="upload">Añadir archivos</Button>
              <HelperText type={sellFiles.length ? 'info' : 'error'}>
                {sellFiles.length ? `${sellFiles.length} archivo(s) añadidos` : 'Debes adjuntar archivos'}
              </HelperText>
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSell(false)}>Cancelar</Button>
            <Button loading={sellMutation.isPending} onPress={() => submitTx('sell')}>Aceptar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Portal>
        <Snackbar visible={!!snack} onDismiss={() => setSnack(null)} duration={3000}>
          {snack}
        </Snackbar>
      </Portal>
    </>
  );
}