export type Session = {
  token: string;
  userRole: string;
  companyId: string;
  user?: {
    id: string;
    username: string;
    name?: string;
  };
};