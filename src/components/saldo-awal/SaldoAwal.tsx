// "use client";
// import { useCallback, useEffect, useMemo, useState } from "react";
// import axios from "axios";
// import {
//   Button,
//   ComboBox,
//   Input,
//   Label,
//   ListBox,
//   Modal,
//   Spinner,
//   Table,
//   TextField,
//   useOverlayState,
// } from "@heroui/react";
// import { api, errMsg, rp } from "@/lib/api";
// import { Form, Master, Saldo } from "@/type/saldoAwalType";
// import Pick from "../form-fields/Pick";
// import Field from "../form-fields/Field";

// const KOSONG: Form = {
//   kodeRek: "",
//   kodeSub: "",
//   spesifikasi: "",
//   satuan: "",
//   jumlah: "",
//   harga: "",
// };

// const dariBaris = (r: Saldo): Form => ({
//   kodeRek: r.kodeRek,
//   kodeSub: r.kodeSub,
//   spesifikasi: r.spesifikasi,
//   satuan: r.satuan,
//   jumlah: String(r.jumlah),
//   harga: String(r.harga),
// });

// // 409 = data di sheet sudah berubah, daftar perlu dimuat ulang
// const sudahBerubah = (e: unknown) =>
//   axios.isAxiosError(e) && e.response?.status === 409;

// export default function SaldoAwal() {
//   const [rows, setRows] = useState<Saldo[] | null>(null);
//   const [m, setM] = useState<Master>({ barang: [], rekening: [], sub: [] });
//   const [cari, setCari] = useState("");
//   const [f, setF] = useState<Form>(KOSONG);
//   const [edit, setEdit] = useState<Saldo | null>(null);
//   const [hapus, setHapus] = useState<Saldo | null>(null);
//   const [err, setErr] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [deleting, setDeleting] = useState(false);
//   const modal = useOverlayState();
//   const konfirmasi = useOverlayState();
//   const set = (k: keyof Form, v: string) => setF((s) => ({ ...s, [k]: v }));

//   const muat = useCallback(() => {
//     api
//       .get<Saldo[]>("/saldo-awal")
//       .then((r) => setRows(r.data))
//       .catch((e: unknown) => {
//         setErr(errMsg(e));
//         setRows([]);
//       });
//   }, []);
//   useEffect(() => {
//     muat();
//     api
//       .get<Master>("/master")
//       .then((r) => setM(r.data))
//       .catch((e: unknown) => setErr(errMsg(e)));
//   }, [muat]);

//   const tampil = useMemo(
//     () =>
//       (rows ?? []).filter(
//         (r) =>
//           !cari ||
//           `${r.spesifikasi} ${r.namaSub} ${r.kodeRek}`
//             .toLowerCase()
//             .includes(cari.toLowerCase()),
//       ),
//     [rows, cari],
//   );
//   const totalSemua = useMemo(
//     () => tampil.reduce((a, r) => a + r.total, 0),
//     [tampil],
//   );

//   const namaBarang = useMemo(
//     () =>
//       Array.from(
//         new Set(
//           m.barang
//             .filter((b) => !f.kodeRek || b.rek === f.kodeRek)
//             .map((b) => b.nama),
//         ),
//       ),
//     [m.barang, f.kodeRek],
//   );
//   const total = (+f.jumlah || 0) * (+f.harga || 0);

//   const bukaTambah = () => {
//     setErr("");
//     setEdit(null);
//     setF(KOSONG);
//     modal.open();
//   };
//   const bukaEdit = (r: Saldo) => {
//     setErr("");
//     setEdit(r);
//     setF(dariBaris(r));
//     modal.open();
//   };
//   const tutupForm = () => {
//     modal.close();
//     setEdit(null);
//     setF(KOSONG);
//   };
//   const bukaHapus = (r: Saldo) => {
//     setErr("");
//     setHapus(r);
//     konfirmasi.open();
//   };
//   const tutupHapus = () => {
//     konfirmasi.close();
//     setHapus(null);
//   };
//   const segarkan = () => {
//     setRows(null);
//     muat();
//   };

//   async function simpan() {
//     setSaving(true);
//     setErr("");
//     try {
//       const data = { ...f, jumlah: +f.jumlah, harga: +f.harga };
//       if (edit)
//         await api.put("/saldo-awal", {
//           baris: edit.baris,
//           sidik: edit.sidik,
//           data,
//         });
//       else await api.post("/saldo-awal", data);
//       tutupForm();
//       segarkan();
//     } catch (e) {
//       setErr(errMsg(e));
//       if (sudahBerubah(e)) {
//         tutupForm();
//         segarkan();
//       }
//     } finally {
//       setSaving(false);
//     }
//   }

//   async function hapusData() {
//     if (!hapus) return;
//     setDeleting(true);
//     setErr("");
//     try {
//       await api.delete("/saldo-awal", {
//         data: { baris: hapus.baris, sidik: hapus.sidik },
//       });
//       tutupHapus();
//       segarkan();
//     } catch (e) {
//       setErr(errMsg(e));
//       if (sudahBerubah(e)) {
//         tutupHapus();
//         segarkan();
//       }
//     } finally {
//       setDeleting(false);
//     }
//   }

//   return (
//     <div className="space-y-5">
//       <div className="flex flex-wrap items-end justify-between gap-3">
//         <div>
//           <h1 className="text-2xl font-semibold">Saldo awal</h1>
//           <p className="text-muted">
//             Saldo akhir tahun lalu. Tersimpan di sheet PEMBELIAN kolom H, I, dan
//             J.
//           </p>
//         </div>
//         <Button variant="primary" onPress={bukaTambah}>
//           Tambah saldo awal
//         </Button>
//       </div>

//       <TextField
//         aria-label="Cari"
//         className="w-full max-w-sm"
//         value={cari}
//         onChange={setCari}
//       >
//         <Input placeholder="Cari barang, sub kegiatan, atau kode rekening" />
//       </TextField>

//       {err && !modal.isOpen && !konfirmasi.isOpen && (
//         <p
//           role="alert"
//           className="rounded-lg border border-danger p-3 text-danger"
//         >
//           {err}
//         </p>
//       )}

//       {!rows ? (
//         <div className="flex items-center gap-2 text-muted">
//           <Spinner size="sm" /> Memuat data…
//         </div>
//       ) : (
//         <>
//           <Table>
//             <Table.ScrollContainer>
//               <Table.Content
//                 aria-label="Daftar saldo awal"
//                 className="min-w-225"
//               >
//                 <Table.Header>
//                   <Table.Column isRowHeader>Spesifikasi barang</Table.Column>
//                   <Table.Column>Sub kegiatan</Table.Column>
//                   <Table.Column className="text-end">Jumlah</Table.Column>
//                   <Table.Column className="text-end">Harga satuan</Table.Column>
//                   <Table.Column className="text-end">Total</Table.Column>
//                   <Table.Column>Keterangan</Table.Column>
//                   <Table.Column className="text-end">Aksi</Table.Column>
//                 </Table.Header>
//                 <Table.Body
//                   renderEmptyState={() => (
//                     <p className="p-6 text-center text-muted">
//                       Belum ada saldo awal
//                     </p>
//                   )}
//                 >
//                   {tampil.map((r) => (
//                     <Table.Row key={r.baris} id={r.baris}>
//                       <Table.Cell>
//                         <p className="font-medium">{r.spesifikasi}</p>
//                         <p className="text-xs text-muted">{r.kodeRek}</p>
//                       </Table.Cell>
//                       <Table.Cell>
//                         <p>{r.namaSub}</p>
//                         <p className="text-xs text-muted">{r.kodeSub}</p>
//                       </Table.Cell>
//                       <Table.Cell className="whitespace-nowrap text-end tabular-nums">
//                         {rp(r.jumlah)} {r.satuan}
//                       </Table.Cell>
//                       <Table.Cell className="text-end tabular-nums">
//                         {rp(r.harga)}
//                       </Table.Cell>
//                       <Table.Cell className="text-end tabular-nums">
//                         {rp(r.total)}
//                       </Table.Cell>
//                       <Table.Cell>
//                         {r.adaPengadaan && (
//                           <span className="rounded-full bg-default px-2 py-0.5 text-xs">
//                             Sudah ada pengadaan
//                           </span>
//                         )}
//                       </Table.Cell>
//                       <Table.Cell>
//                         <div className="flex justify-end gap-2">
//                           <Button
//                             size="sm"
//                             variant="tertiary"
//                             onPress={() => bukaEdit(r)}
//                           >
//                             Edit
//                           </Button>
//                           <Button
//                             size="sm"
//                             variant="danger"
//                             onPress={() => bukaHapus(r)}
//                           >
//                             Hapus
//                           </Button>
//                         </div>
//                       </Table.Cell>
//                     </Table.Row>
//                   ))}
//                 </Table.Body>
//               </Table.Content>
//             </Table.ScrollContainer>
//           </Table>
//           {tampil.length > 0 && (
//             <p className="text-end text-sm">
//               Total saldo awal:{" "}
//               <span className="font-semibold tabular-nums">
//                 Rp {rp(totalSemua)}
//               </span>
//             </p>
//           )}
//         </>
//       )}

//       {/* Form tambah / edit */}
//       <Modal>
//         <Modal.Backdrop
//           isOpen={modal.isOpen}
//           onOpenChange={(o) => (o ? modal.open() : tutupForm())}
//           isDismissable={!saving}
//         >
//           <Modal.Container scroll="inside">
//             <Modal.Dialog className="sm:max-w-2xl">
//               <Modal.CloseTrigger />
//               <Modal.Header>
//                 <Modal.Heading>
//                   {edit ? "Edit saldo awal" : "Tambah saldo awal"}
//                 </Modal.Heading>
//               </Modal.Header>
//               <Modal.Body>
//                 {edit?.adaPengadaan && (
//                   <p className="mb-3 rounded-lg bg-default p-3 text-sm">
//                     Barang ini sudah punya data pengadaan di baris yang sama.
//                     Kalau barang, sub kegiatan, atau harga diubah, saldo awal
//                     dipindah ke baris lain dan data pengadaan tetap di baris
//                     semula.
//                   </p>
//                 )}
//                 <div className="grid gap-4 p-1 md:grid-cols-2">
//                   <Pick
//                     label="Kode rekening"
//                     required
//                     value={f.kodeRek}
//                     onChange={(v) => set("kodeRek", v)}
//                     items={m.rekening.map((r) => ({
//                       id: r.kode,
//                       text: `${r.kode} – ${r.uraian}`,
//                     }))}
//                   />
//                   <Pick
//                     label="Sub kegiatan"
//                     required
//                     value={f.kodeSub}
//                     onChange={(v) => set("kodeSub", v)}
//                     placeholder={
//                       m.sub.length ? "Pilih" : "Isi sheet “Sub Kegiatan” dulu"
//                     }
//                     items={m.sub.map((s) => ({ id: s.kode, text: s.nama }))}
//                   />
//                   <ComboBox
//                     className="md:col-span-2"
//                     fullWidth
//                     isRequired
//                     allowsCustomValue
//                     inputValue={f.spesifikasi}
//                     onInputChange={(v) => set("spesifikasi", v)}
//                     onSelectionChange={(k) =>
//                       k && set("spesifikasi", String(k))
//                     }
//                   >
//                     <Label>Spesifikasi nama barang</Label>
//                     <ComboBox.InputGroup>
//                       <Input placeholder="Ketik atau pilih dari daftar" />
//                       <ComboBox.Trigger />
//                     </ComboBox.InputGroup>
//                     <ComboBox.Popover>
//                       <ListBox>
//                         {namaBarang.map((n) => (
//                           <ListBox.Item key={n} id={n} textValue={n}>
//                             {n}
//                             <ListBox.ItemIndicator />
//                           </ListBox.Item>
//                         ))}
//                       </ListBox>
//                     </ComboBox.Popover>
//                   </ComboBox>
//                   <Field
//                     label="Satuan"
//                     required
//                     value={f.satuan}
//                     onChange={(v) => set("satuan", v)}
//                   />
//                   <Field
//                     label="Jumlah"
//                     type="number"
//                     required
//                     value={f.jumlah}
//                     onChange={(v) => set("jumlah", v)}
//                   />
//                   <Field
//                     label="Harga satuan (Rp)"
//                     type="number"
//                     required
//                     value={f.harga}
//                     onChange={(v) => set("harga", v)}
//                   />
//                 </div>
//                 <div className="mt-4 rounded-lg bg-default p-3 text-sm">
//                   <p className="text-muted">Total nilai saldo awal</p>
//                   <p className="font-semibold tabular-nums">Rp {rp(total)}</p>
//                 </div>
//                 {err && (
//                   <p role="alert" className="mt-3 text-danger">
//                     {err}
//                   </p>
//                 )}
//               </Modal.Body>
//               <Modal.Footer>
//                 <Button
//                   variant="tertiary"
//                   onPress={tutupForm}
//                   isDisabled={saving}
//                 >
//                   Batal
//                 </Button>
//                 <Button variant="primary" onPress={simpan} isPending={saving}>
//                   {edit ? "Simpan perubahan" : "Simpan saldo awal"}
//                 </Button>
//               </Modal.Footer>
//             </Modal.Dialog>
//           </Modal.Container>
//         </Modal.Backdrop>
//       </Modal>

//       {/* Konfirmasi hapus */}
//       <Modal>
//         <Modal.Backdrop
//           isOpen={konfirmasi.isOpen}
//           onOpenChange={(o) => (o ? konfirmasi.open() : tutupHapus())}
//           isDismissable={!deleting}
//         >
//           <Modal.Container>
//             <Modal.Dialog className="sm:max-w-md">
//               <Modal.CloseTrigger />
//               <Modal.Header>
//                 <Modal.Heading>Hapus saldo awal?</Modal.Heading>
//               </Modal.Header>
//               <Modal.Body>
//                 {hapus && (
//                   <div className="space-y-2 text-sm">
//                     <p>
//                       Saldo awal{" "}
//                       <span className="font-medium">{hapus.spesifikasi}</span> (
//                       {rp(hapus.jumlah)} {hapus.satuan} @ Rp {rp(hapus.harga)})
//                       akan dihapus dari sheet PEMBELIAN.
//                     </p>
//                     {hapus.adaPengadaan && (
//                       <p className="text-muted">
//                         Data pengadaan di baris yang sama tidak ikut terhapus.
//                       </p>
//                     )}
//                   </div>
//                 )}
//                 {err && (
//                   <p role="alert" className="mt-3 text-danger">
//                     {err}
//                   </p>
//                 )}
//               </Modal.Body>
//               <Modal.Footer>
//                 <Button
//                   variant="tertiary"
//                   onPress={tutupHapus}
//                   isDisabled={deleting}
//                 >
//                   Batal
//                 </Button>
//                 <Button
//                   variant="danger"
//                   onPress={hapusData}
//                   isPending={deleting}
//                 >
//                   Hapus
//                 </Button>
//               </Modal.Footer>
//             </Modal.Dialog>
//           </Modal.Container>
//         </Modal.Backdrop>
//       </Modal>
//     </div>
//   );
// }
