import { TRANSACTION_STATUS } from '@/features/transactions/constants';
import type { Animal, BreedGroup, FileRef } from './types';

const fileBase = `${process.env.EXPO_PUBLIC_API_URL}${process.env.EXPO_PUBLIC_FILE_API_URL ?? '/files/'}`;

/** Devuelve la URL de imagen desde un FileEntity (id) o un placeholder */
export const fileUrl = (f?: FileRef | null) =>
  f?.id ? `${fileBase}${f.id}` : 'https://placehold.co/80x80?text=Pet';

export const getExtFromFilename = (name?: string) => {
  if (!name) return 'jpg';
  const dot = name.lastIndexOf('.');
  if (dot === -1) return 'jpg';
  return name.slice(dot + 1).toLowerCase();
};

export const safeExt = (ext?: string) => {
  if (!ext) return 'jpg';
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) {
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  return 'jpg';
};

/** Normaliza un AnimalEntity JSON (lo que responde tu backend) a nuestros tipos */
export function toAnimal(a: any): Animal {
  const transactions = Array.isArray(a.transactions) ? a.transactions : [];
  const pending = transactions.some((t: any) => String(t.status) === TRANSACTION_STATUS.PENDING);

  return {
    id: String(a.id),
    status: Number(a.status ?? 0),
    specieId: String(a.specieId),
    breedId: String(a.breedId),
    colorId: a.colorId ? String(a.colorId) : null,
    birthDate: String(a.birthDate),
    creationDate: String(a.creationDate),
    companyId: String(a.companyId ?? ''),
    gender: String(a.gender),
    price: Number(a.price ?? 0),
    pictures: (a.pictures ?? []).map((p: any) => ({ id: String(p.id), filename: p.filename, type: p.type })),
    specie: { id: String(a.specie?.id ?? a.specieId), name: String(a.specie?.name ?? '') },
    breed: {
      id: String(a.breed?.id ?? a.breedId),
      name: String(a.breed?.name ?? ''),
      picture: a.breed?.picture ? { id: String(a.breed.picture.id), filename: a.breed.picture.filename, type: a.breed.picture.type } : null,
    },
    color: a.color ? { id: String(a.color.id), name: String(a.color.name) } : null,
    transactionPending: Boolean(a.transactionPending ?? pending),
  };
}

/** Normaliza el grupo que te devuelve /getAvailablesGroupByBreed */
export function toBreedGroup(g: any): BreedGroup {
  return {
    id: String(g.id),                 // breed.id
    name: String(g.name),             // breed.name
    animals: (g.animals ?? []).map(toAnimal),
  };
}