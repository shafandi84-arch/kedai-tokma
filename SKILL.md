# SKILL.md - Kedai Tokma 3D Web Store (Three.js)

## 1. Struktur Fail & Aset
- Lokasi projek: C:\Users\User\kedai-tokma\
- Fail utama: index.html
- Folder gambar: C:\Users\User\kedai-tokma\img\

## 2. Senarai Menu, Harga & Koordinat 3D
| Item | Harga | unitPrice | Lokasi | Koordinat (x,y,z) | scale |
|---|---|---|---|---|---|
| Nasi Lemak Biasa | RM 3.50 | 3.50 | Kaunter Kiri | [-2.8, 1.38, -2.25] | 0.68 |
| Bihun Goreng Tokma | RM 3.50 | 3.50 | Kaunter Kiri | [-2.55, 1.38, -3.1] | 0.65 |
| Mee Goreng Tokma | RM 3.50 | 3.50 | Kaunter Kiri | [-2.55, 1.38, -3.95] | 0.65 |
| Karipap Pusing (5 bj) | RM 5.00 | 5.00 | Kaunter Kanan | [1.35, 1.20, -0.5] | 0.55 |
| Donat Kampung (5 bj) | RM 5.00 | 5.00 | Kaunter Kanan | [2.05, 1.20, -0.5] | 0.52 |
| Sardin Roll | RM 2.50 | 2.50 | Kaunter Kanan | [2.75, 1.20, -0.5] | 0.52 |
| Pulut Inti (2 bj) | RM 3.00 | 3.00 | Rak Belakang T2 | [0.8, 1.86, -7.45] | 0.62 |
| Kaswi Rose (3 bj) | RM 3.00 | 3.00 | Rak Belakang T2 | [1.7, 1.86, -7.45] | 0.62 |
| Donat Sambal (4 bj) | RM 5.00 | 5.00 | Rak Belakang T2 | [2.6, 1.86, -7.45] | 0.62 |

## 3. Update Kalendar Tempahan
Edit array `tempahan` dan `kalendarBulan` dalam index.html.
- startDay: 0=Ahd, 1=Isn, 2=Sel, 3=Rab, 4=Kha, 5=Jum, 6=Sab.

## 4. Nota PowerShell
Sentiasa guna single-quoted here-string `@' ... '@` supaya `${...}` JS tidak dipadam PowerShell.
.
