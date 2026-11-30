# StrideCue Dashboard

Dashboard monitoring lokal untuk StrideCue (React + TypeScript + Tailwind CSS + Recharts).
Mobile-first: tampilan utama untuk smartphone (±390 px), berubah menjadi sidebar di tablet/desktop.

> Tahap saat ini: **prototipe dengan data simulasi**. Belum terhubung ke perangkat.
> Tidak ada cloud, login, atau layanan eksternal — semuanya berjalan di `localhost`.

## Menjalankan

Butuh [Node.js](https://nodejs.org/) versi 20 atau lebih baru.

```bash
cd app
npm install        # sekali saja
npm run dev        # buka http://localhost:5173
```

Untuk mencoba di HP: sambungkan HP ke Wi-Fi yang sama, lalu buka alamat **Network** yang
ditampilkan `npm run dev` (misalnya `http://192.168.1.10:5173`).

Build produksi: `npm run build`, lalu `npm run preview`.

## Halaman

| Halaman | Isi |
|---|---|
| Overview | Status sistem, kartu Anklet & Wristband, ringkasan eksperimen |
| Monitoring | Grafik real-time IMU (accel/gyro), FSR, GSR (1 menit) |
| Cue | START/STOP cue, BPM 40–180, pulse width, animasi motor, countdown 30 s |
| Recording | START/STOP recording, label aktivitas, MARK EVENT, riwayat sesi |
| Diagnostics | Kesehatan perangkat (seq, t_us, missed_ticks, rate, gap, flatline, saturasi) |

Menu **Settings** (ikon roda gigi) berisi simulasi perangkat terputus dan gangguan sensor
untuk mencoba tampilan status.

## Arsitektur data

```
src/data/
  types.ts        model data (SensorSample = satu baris CSV firmware)
  constants.ts    batas dari firmware & prepare_dataset.py (BPM, pulsa, 30 s, QC)
  DataSource.ts   kontrak UI <-> sumber data
  mockSource.ts   implementasi simulasi (saat ini)
  store.ts        hook React + TITIK PENGGANTIAN sumber data
  diagnostics.ts  penilaian Normal / Warning / Error
src/components/   komponen UI (tidak tahu dari mana data berasal)
src/pages/        lima halaman
```

Komponen UI hanya memakai `useSystem`, `useSamples`, dan perintah di `source`.
Untuk menyambungkan backend asli, buat implementasi baru dari interface `DataSource`
lalu ganti satu baris di `src/data/store.ts`.

### Rencana integrasi backend (FastAPI lokal)

| Kebutuhan UI (`DataSource`) | Backend |
|---|---|
| `getSamples`, perubahan status | WebSocket `ws://localhost:8000/ws` — baris sensor + status `link_up`/`link_lost`, `sensors_ok` |
| `startCue` / `stopCue` / `setBpm` / `setPulseMs` | REST `POST /api/cue/...` → diteruskan ke perintah Serial `c`, `x`, `+`/`-`, `]`/`[` |
| `startRecording` / `stopRecording` / `setActivity` / `markEvent` | REST `POST /api/recording/...` → perintah `s`, `0`–`9`, `m` |
| Riwayat sesi | REST `GET /api/sessions` → dibaca dari `dataset/sessions.csv` |

## Catatan

- **Label "Sitting"** belum punya kode di firmware (label 0–9 sudah terpakai semua).
  Kode label perlu ditambahkan di firmware dan `docs/recording_protocol.md` sebelum dipakai merekam.
- **Missed samples wristband** belum dilaporkan firmware (paket status wristband belum punya
  nomor urut), jadi tampil sebagai `—` saat memakai perangkat asli.
- **Indikator kontak kaki (FSR)** hanya perkiraan tampilan dari rentang tekanan di jendela grafik,
  bukan deteksi langkah yang tervalidasi.
- Firmware hanya menerima perubahan BPM per 5, sehingga slider juga bergeser per 5 BPM.
