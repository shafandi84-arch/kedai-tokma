# Kedai TokMa: panel admin dan CSV order
- Existing checkout and prices are unchanged. Once the API is configured, the product tag and item popup show remaining selling units instead of the price. Bundles count as packs. Zero means HABIS; unset stock is unavailable until the owner sets it. The cart and WhatsApp still calculate RM totals. The previously existing customer browser behavior has not been changed.
- Verify Workers Free in the owner's account before provisioning. Create a separate private D1 database named kedai-tokma. No customer info goes in the repo. Copy wrangler.example.toml to wrangler.toml externally, fill in the D1 ID and the actual HTTPS shop origin (origin only, no path), and apply migrations via Wrangler. The migration preserves the two already-public calendar bookings. Their date/time/menu/count are legacy entries, with migration reference timestamps.
- Set ADMIN_TOKEN as a Worker secret, not a variable in public source. Generate 32 random bytes and encode as 64 hex characters (for example, use Node's crypto.randomBytes(32).toString('hex') in a trusted terminal). Keep it in your password manager; never send it in chat or commit it. Deploy the Worker, and put its HTTPS origin in tokma-config.js. The admin page at /admin/ uses this secret for admin API requests and keeps it in memory until logout/reload. The public API returns only stock and calendar date/time/menu.
- Enter real stock counts before public rollout. No assumed quantities are seeded. Stock is manually controlled and is not reduced automatically by WhatsApp or a future calendar booking. Enter the menu/quantity/date/time from a WhatsApp message in admin and press Sahkan. Calendar updates on open or within 30 seconds while visible. Calendar bookings and today's stock are independent.
- The private CSV is generated from the current record on each download, one row per item and order ID. It is current immediately after confirmation/cancellation. It has no customer names, addresses or phone numbers. A downloaded copy is a snapshot, not a file that changes on the device. The public calendar never reads the CSV.
- Test with dummy data on a preview, verify rejected unauthenticated CSV access and verify stock zero, cancelled booking and WhatsApp RM totals, then enable the live config. Do not use paid hosting tiers.


### Pilihan tempahan terus ke admin (branch ujian)
Sebelum memasang kod versi ini, jalankan hanya migration tambahan `0002_pending.sql` pada
salinan D1 ujian dahulu. Kod checkout WhatsApp sedia ada kekal. Pada booking kalendar,
butang panel meminta pelanggan memilih kuantiti menu dan menyimpan rekod menunggu.
Sahkan atau tolak melalui admin. Kelulusan menghasilkan rekod tunggal dalam kalendar/CSV,
menggunakan ID yang sama. Nama dan alamat pilihan hanya kelihatan kepada admin sebelum
keputusan dan dipadam selepasnya; salin butiran penghantaran yang diperlukan sebelum sahkan.
Jangan merge, deploy atau guna pesanan sebenar sebelum ujian di staging dan semakan owner.
