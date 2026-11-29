import FormLogin from "@/components/login/FormLogin";

export default function Login() {
  return (
    <main className="h-screen w-screen overflow-hidden flex items-center justify-center">
      {/* <section className="hidden flex-col justify-between bg-accent p-12 text-accent-foreground lg:flex">
        <p className="text-sm opacity-80">Sekretariat Daerah Kota Semarang</p>
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-tight">
            Persediaan tercatat per harga, keluar sesuai urutan masuk.
          </h1>
          <p className="mt-4 max-w-sm opacity-80">
            Pengadaan dan pengeluaran barang pakai habis langsung tersimpan ke
            spreadsheet bagian Anda.
          </p>
        </div>
        <p className="text-xs opacity-60">
          Akun disiapkan oleh Bagian Keuangan.
        </p>
      </section> */}
      <FormLogin />
    </main>
  );
}
