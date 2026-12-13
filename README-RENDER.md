# Render bundle: demo

Bundle ini dibuat oleh tools/prepare_gh_bundle.py dari project `demo`.
Isinya: kode Remotion (engines/remotion) + folder public/ yang sudah
disiapkan (timeline.json + aset) + workflow GitHub Actions paralel.

## Cara pakai
1. Buat repo GitHub baru (publik = runner standar gratis tanpa batas menit;
   privat = kuota menit gratis bulanan). Repo ini berisi kode + aset video
   (audio narasi ikut terpublikasi bila repo publik) — pertimbangkan privasi.
   Aset besar ditangani Git LFS (lihat .gitattributes) — install git-lfs
   di mesin kamu sebelum push pertama.
2. Push seluruh isi folder ini ke root repo:
     git init && git add -A && git commit -m "render bundle demo"
     git branch -M main && git remote add origin <url-repo> && git push -u origin main
3. Di GitHub: tab Actions -> "Render Remotion (parallel)" -> Run workflow.
   Atur jumlah potongan (default 12, maks 20 paralel di akun free).
4. Setelah job combine selesai, unduh artifact `final-video` (final.mp4).

## Catatan
- Potongan dirender sebagai h264-ts dengan audio WAV terpisah per potongan
  (sesuai blueprint distributed rendering resmi Remotion), lalu digabung
  ffmpeg (video copy, audio di-encode ulang ke AAC).
- Cache npm dipakai via setup-node; browser headless Remotion diunduh
  per job saat pertama render.
