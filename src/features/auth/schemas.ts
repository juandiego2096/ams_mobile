import { z } from 'zod';
export const loginSchema = z.object({
  username: z.string().nonempty('Username requerido'),
  password: z.string().min(4, 'Mínimo 4 caracteres'),
});
export type LoginInput = z.infer<typeof loginSchema>;