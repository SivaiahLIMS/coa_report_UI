interface JwtPayload {
  sub: string;
  role: string;
  userId: number;
  email: string;
  branchId: number;
  iat: number;
  exp: number;
}

export const decodeJwt = (token: string): JwtPayload | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    return null;
  }
};

export const getRoleFromToken = (token: string): string | null => {
  const payload = decodeJwt(token);
  return payload?.role || null;
};

export const getUserIdFromToken = (token: string): number | null => {
  const payload = decodeJwt(token);
  return payload?.userId || null;
};

export const getEmailFromToken = (token: string): string | null => {
  const payload = decodeJwt(token);
  return payload?.email || null;
};

export const getBranchIdFromToken = (token: string): number | null => {
  const payload = decodeJwt(token);
  return payload?.branchId || null;
};

export const isTokenExpired = (token: string): boolean => {
  const payload = decodeJwt(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
};
