FRISS AI — EDGEONE MAKERS FULL-STACK

ISI PROJECT
- index.html + app.js: website chat FRISS AI (desain asli dipertahankan)
- admin.html + admin.js: halaman admin
- cloud-functions/api/chat.js: proxy aman ke Enrai API
- cloud-functions/api/admin-auth.js: validasi password admin
- cloud-functions/api/admin-status.js: status konfigurasi API tanpa membocorkan key
- cloud-functions/api/public-config.js: pengumuman publik dari environment variable

PENTING: TANPA DATABASE
Project ini tidak memakai database. Karena Cloud Functions berjalan serverless, file lokal tidak dijadikan tempat penyimpanan permanen.
- ENRAI_API_KEY dan ADMIN_PASSWORD disimpan sebagai Environment Variables EdgeOne.
- FRISS_ANNOUNCEMENT juga bisa disimpan sebagai Environment Variable agar terlihat oleh semua pengunjung.
- Model, system prompt, dan pengumuman yang disimpan lewat dashboard saat ini disimpan di localStorage browser admin. Artinya hanya berlaku pada browser/perangkat admin tersebut; bukan sinkron ke semua pengunjung.
- Tombol Unduh konfigurasi JSON membantu menyimpan salinan pengaturan lokal. Pengaturan global permanen memerlukan update environment/deploy atau layanan penyimpanan persisten.

CARA DEPLOY
1. Ekstrak ZIP ini.
2. Upload seluruh isi folder ke repository GitHub (disarankan Private).
3. Di EdgeOne Makers, pilih buat project dari Git Repository / Full-stack, bukan menu Drop untuk static upload.
4. Hubungkan repository dan deploy. Pastikan direktori cloud-functions ikut terunggah.
5. Buka Project Settings > Environment Variables, tambahkan:
   ENRAI_API_KEY = API key Enrai milikmu
   ADMIN_PASSWORD = password admin panjang dan unik
   FRISS_ANNOUNCEMENT = (opsional) pengumuman global yang ingin ditampilkan di halaman utama
6. Simpan variable dan lakukan redeploy bila diminta.
7. Buka URL project. Chat ada di / dan dashboard di /admin.html.

KEAMANAN
- Jangan masukkan API key ke index.html, app.js, GitHub, atau chat publik.
- API key yang pernah dibagikan di chat sebaiknya dirotasi/revoke lalu buat key baru.
- Jangan bagikan ADMIN_PASSWORD.
- Admin dashboard tidak menampilkan API key mentah.
- Autentikasi dashboard ini memakai password yang diverifikasi backend. Untuk produksi publik berskala besar, tambahkan proteksi rate limit/anti brute-force pada lapisan EdgeOne.

BATAS GAMBAR
Upload dibatasi 3 MB dari sisi browser agar request base64 tidak melewati batas request fungsi. Dukungan analisis gambar tetap bergantung pada model Enrai yang digunakan.

CATATAN FITUR
Dashboard sengaja tidak mengklaim bisa mengubah Environment Variables EdgeOne secara otomatis. Perubahan API key dan pengumuman global dilakukan melalui Environment Variables di console EdgeOne. Tanpa database atau penyimpanan persisten, pengaturan browser (model/personality/pengumuman lokal) tidak otomatis dibagikan ke perangkat pengguna lain.
