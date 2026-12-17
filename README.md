[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Maden091/iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Maden091/iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

# Bulk IBAN Checksum Validator

Validator checksum IBAN massal (ISO 13616 / mod-97) untuk Node.js 22+ tanpa dependensi eksternal.

## Algoritma

Setiap file input dibaca sekali sebagai `Buffer` dan diproses per baris tanpa regex maupun `BigInt`:

1. **Pemecahan baris**: pemisah baris adalah `\n` (CRLF `\r\n` mengabaikan `\r` di akhir baris). File kosong menghasilkan output kosong. Newline terakhir tidak menambah baris ekstra, sedangkan baris terakhir tanpa newline tetap diproses.
2. **Normalisasi ASCII**: hanya spasi `U+0020` (`0x20`) yang diabaikan; tab dan whitespace lain tidak dihapus. Huruf kecil ASCII `a-z` diubah ke `A-Z`. Byte non-ASCII (`>= 0x80`) selalu dianggap tidak valid.
3. **Kode negara (`CC`)**: dua karakter ter-normalisasi pertama bila keduanya huruf ASCII `A-Z`; jika tidak, `CC` adalah `XX` dan hasilnya `XX INVALID`.
4. **Validasi pola & panjang**: panjang ter-normalisasi harus `15..34` dan cocok pola `^[A-Z]{2}[0-9]{2}[A-Z0-9]+$`.
5. **Checksum mod-97 inkremental**: pemindaian satu pass memakai tabel lookup `Int8Array(256)` tanpa regex maupun `BigInt`. Karakter indeks `4..len-1` diakumulasikan dengan reduksi `% 97` tertunda (menjaga nilai tetap dalam batas integer 31-bit), lalu 4 karakter awal (`CC` dan 2 digit cek) dilipat dalam satu operasi `% 97` terakhir. Output ditulis langsung sebagai byte ASCII ke satu `Buffer` tanpa alokasi string per baris.

## Cara Menjalankan

### Mode Grader

Membaca seluruh file `*.in` dari `MAKEFUN_INPUT_DIR` (default `/input`) dan menulis hasilnya ke `MAKEFUN_OUTPUT_DIR` (default `/output`) dengan ekstensi `.out`:

```bash
MAKEFUN_INPUT_DIR=/path/to/in MAKEFUN_OUTPUT_DIR=/path/to/out node main.ts
```

### Mode Lokal (`stdin` -> `stdout`)

Jika direktori input grader tidak ditemukan atau tidak berisi file `*.in`, program membaca dari `stdin` dan menulis ke `stdout`:

```bash
node main.ts < candidates.txt
```

## Contoh

Input:

```text
GB82 WEST 1234 5698 7654 32
DE89 3704 0044 0532 0130 01
12345
```

Output:

```text
GB VALID
DE INVALID
XX INVALID
```
