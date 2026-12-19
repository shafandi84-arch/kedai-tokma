# LOG.md - Sejarah Pembangunan Kedai Tokma 3D

## Disember 2026
1. Menu & Visual: Karipap tanpa telur rebus, Sardin Roll roti telur & biskut (RM2.50), auto-rename .jpeg ke .jpg, tambah Pulut Inti (putih), Kaswi Bunga Rose & Donat Sambal.
2. Penempatan 3D: Karipap, Donat & Sardin Roll di kaunter kanan (y=1.20), kuih rak belakang (y=1.86).
3. Troli & POS 3D: Sistem Cart + kiraan automatik + POS 3D dengan skrin LED live, printer resit & bunyi Kaching.
4. Harga Set: Pulut Inti RM3/2, Donat Sambal RM5/4, Kaswi RM3/3, Karipap RM5/5, Donat RM5/5.
5. Dekorasi & Lock: Lantai tiles, 3 lampu gantung, 2 pokok, Papan Menu, kawalan WASD + lock sempadan belakang kedai.
6. Kalendar Tokma (Dis 2026): 22.12 (7:45 AM) 20 pax Bihun Goreng Kanak-Kanak; 24.12 (8:00 AM) 20 pax Nasi Lemak.
7. Bug Fix: Baiki skrin biru kosong akibat duplicate const dan double-quoted here-string PowerShell.
8. Deploy Live (19 Dis 2026): Berjaya dimuat naik ke GitHub & Cloudflare Pages (pelan percuma RM0).
   - GitHub Repo: https://github.com/shafandi84-arch/kedai-tokma
   - Cloudflare Pages: https://kedai-tokma.pages.dev/
9. Kemas Kini UX & Visual (19 Dis 2026):
   - Borang Tempahan dalam pop-up Kalendar Tokma ("Tarikh lain masih OPEN!", Tarikh, Masa, Nama, No Rumah, No Jalan, Order apa → WhatsApp 60132027884).
   - Quick View Kamera mesra telefon (`Depan`, `Lauk`, `Kuih & POS`, `Rak & Kalendar`) dengan smooth glide.
   - Floating Price Tag atas setiap makanan + suiz `soldOut` (tag merah HABIS, sprite pudar, kunci butang tambah troli).
   - Auto-save & sync alamat pelanggan (`localStorage`: Nama, No Rumah, No Jalan) antara troli dan borang kalendar.
   - Makeover visual: kaunter slat kayu menegak (fluted), trim emas, wainscoting two-tone (hijau sage gelap & krim), skirting kaki dinding gelap, AmbientLight 0.42 & PointLight warm lebih kuat untuk bayang/depth.
