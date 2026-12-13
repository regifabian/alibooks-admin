/** Customer di dropdown filter halaman Orders. */
export type CustomerOption = {
  id: string;
  username: string;
  email: string;
  avatar_url: string | null;
  orderCount: number;
};

/** Inisial untuk avatar, dipakai kalau customer tidak punya foto profil. */
export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return (parts.map((n) => n[0] || "").join("") || "?").toUpperCase();
}
