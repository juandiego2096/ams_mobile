export type FileRef = { id: string; filename?: string; type?: string };

export type Breed = {
  id: string;
  name: string;
  picture?: FileRef | null;
};

export type Specie = { id: string; name: string };
export type Color  = { id: string; name: string };

export type Animal = {
  id: string;
  status: number;
  specieId: string;
  breedId: string;
  colorId?: string | null;
  birthDate: string;      // ISO
  creationDate: string;   // ISO
  companyId: string;
  gender: 'Macho' | 'Hembra' | string;
  price: number;
  pictures?: FileRef[];
  specie: Specie;
  breed: Breed;
  color?: Color | null;
  transactionPending?: boolean;
};

export type BreedGroup = {
  id: string;        // breed.id
  name: string;      // breed.name
  animals: Animal[]; // ya normalizados
};