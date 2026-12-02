import type { useOverlayState } from "@heroui/react";

// Hasil useOverlayState() (isOpen, open, close, setOpen, ...)
export type OverlayState = ReturnType<typeof useOverlayState>;

export interface FormPengadaan {
  kodeBarang: string;
  namaBarang: string;
  spesifikasi: string;
  merek: string;
  jumlah: string;
  satuan: string;
  harga: string;
  atribusi: string;
  kodeSub: string;
  kodeRek: string;
  tanggal: string;
  bentuk: string;
  penyedia: string; // kolom S (sebelumnya tglDok)
  nomor: string;
  ket: string;
}

export interface DataPengadaan {
  baris: number;
  sidik: string;
  kodeBarang: string;
  namaBarang: string;
  spesifikasi: string;
  merek: string;
  jumlah: number;
  satuan: string;
  harga: number;
  totalNilai: number; // harga satuan × jumlah
  atribusi: number;
  nilai: number; // nilai perolehan (termasuk atribusi)
  hargaPerolehan: number;
  kodeSub: string;
  namaSub: string;
  kodeRek: string;
  uraian: string; // uraian belanja (nama kode rekening)
  tanggal: string;
  bentuk: string;
  penyedia: string;
  nomor: string;
  ket: string;
}

export interface DataBarang {
  rek: string;
  nama: string;
}

export interface DataRekening {
  kode: string;
  uraian: string;
}

export interface DataSub {
  kode: string;
  nama: string;
}

export interface DataMaster {
  barang: DataBarang[];
  rekening: DataRekening[];
  sub: DataSub[];
}

export interface ItemSelect {
  id: string;
  text: string;
}

export interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  className?: string;
}

export interface PickProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: ItemSelect[];
  required?: boolean;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}
