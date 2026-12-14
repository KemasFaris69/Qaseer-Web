'use client';

import { createContext, useContext } from 'react';

// Diisi oleh (dashboard)/layout.js setelah cek login: { user, updateUser }
export const UserContext = createContext({ user: null, updateUser: () => {} });

// can('po:approve') -> true/false sesuai permission role user yang login
export default function useUser() {
  const { user, updateUser } = useContext(UserContext);
  const can = (permission) => user?.permissions.includes(permission) ?? false;
  return { user, can, updateUser };
}
