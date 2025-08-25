import type { Session } from '@/auth/types';
let _session: Session | null = null;
export const setSessionInMemory = (s: Session | null) => { _session = s; };
export const getSessionInMemory = () => _session;