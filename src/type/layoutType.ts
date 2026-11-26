export interface Bagian {
  id: string;
  nama: string;
}

export interface UserProfile {
  nama: string;
  username: string;
  role: "admin" | "user";
  bagian: Bagian;
  daftar: Bagian[];
}
