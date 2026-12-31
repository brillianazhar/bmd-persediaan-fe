export type FormBeritaAcara = {
  nomor: string;
  tanggalSingkat: string; // "31 Desember 2026" — dipakai di Lampiran
  kalimatTanggal: string; // kalimat lengkap di Sampul, manual
  pbp: { nama: string; nip: string; pangkatGol: string; jabatan: string };
  kpb: { nama: string; nip: string };
};
