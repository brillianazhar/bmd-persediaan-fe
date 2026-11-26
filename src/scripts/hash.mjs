// Pakai: node scripts/hash.mjs "passwordnya"  → tempel hasilnya ke kolom B sheet Pengguna
import bcrypt from "bcryptjs";
if (!process.argv[2]) {
  console.error('Pakai: node scripts/hash.mjs "password"');
  process.exit(1);
}
console.log(await bcrypt.hash(process.argv[2], 10));
