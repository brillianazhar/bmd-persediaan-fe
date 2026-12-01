const KUNCI = "theme";

// Dijalankan di <head> sebelum halaman tampil, supaya tidak ada kilatan tema yang salah.
// Belum pernah memilih: ikut pengaturan sistem operasi.
export const TEMA_SCRIPT = `(function(){try{var t=localStorage.getItem("${KUNCI}");var g=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var e=document.documentElement;e.classList.toggle("dark",g);e.dataset.theme=g?"dark":"light";e.style.colorScheme=g?"dark":"light"}catch(_){}})()`;

// Balik tema sekarang dan simpan pilihannya
export function ubahTema() {
  const el = document.documentElement;
  const gelap = !el.classList.contains("dark");
  el.classList.toggle("dark", gelap);
  el.dataset.theme = gelap ? "dark" : "light";
  el.style.colorScheme = gelap ? "dark" : "light";
  try {
    localStorage.setItem(KUNCI, gelap ? "dark" : "light");
  } catch {}
}
