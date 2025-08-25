import { api } from './api';

export async function uploadImageAsync(uri: string, companyId: string): Promise<string> {
  const form = new FormData();
  const filename = uri.split('/').pop() ?? `photo-${Date.now()}.jpg`;
  form.append('file', { uri, name: filename, type: 'image/jpeg' } as any);
  form.append('companyId', companyId);

  const { data } = await api.post('/files/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return data?.id ?? data?.file?.id;
}