# StrideCue — Protokol Rekaman Dataset (Tahap 2)

Tujuan: menghasilkan rekaman sensor yang **konsisten antar sesi dan antar subjek**,
dengan informasi sinkronisasi yang cukup agar episode FoG bisa dilabeli dari video
pada Tahap 3. Pada tahap ini belum ada deteksi FoG; cue getaran hanya dipicu manual.

## 0. Etika dan keselamatan (wajib sebelum melibatkan pasien)

- Rekaman dengan penderita Parkinson memerlukan persetujuan komite etik dan
  informed consent tertulis, termasuk izin perekaman video.
- Selalu ada pendamping (spotter) di samping subjek; FoG berisiko menyebabkan jatuh.
- Gunakan ID pseudonim (`S01`, `S02`, ...). Nama asli dan data identitas disimpan
  terpisah, tidak pernah di dalam folder `dataset/`.
- Uji coba awal dilakukan pada orang sehat (kondisi `HC`) sebelum pasien.

## 1. Pemasangan anklet (harus identik setiap sesi)

- Kaki: catat kiri/kanan di kolom `--notes` (mis. `ankle=R`). Gunakan kaki yang sama
  untuk semua sesi subjek tersebut.
- MPU6050 di sisi lateral pergelangan kaki, di atas malleolus, terikat kencang.
- Orientasi sumbu (tandai panah pada casing):
  - X → arah depan (arah berjalan)
  - Y → ke atas / ke bawah (catat mana)
  - Z → keluar dari sisi kaki
  Foto pemasangan pada sesi pertama dan pakai sebagai acuan.
- FSR di bawah tumit (heel) di dalam sol/kaus kaki, posisi sama setiap sesi.

## 1b. Pemasangan wristband

- Motor getar di sisi dalam pergelangan tangan, terikat cukup kencang agar getaran terasa.
- Elektroda GSR di jari telunjuk dan jari tengah (ruas tengah), tangan yang sama dengan
  wristband. Catat tangan kiri/kanan di `--notes` (mis. `wrist=L`).
- Nilai GSR dikirim ke anklet 20 Hz dan dicatat di kolom `gsr`; `-1` berarti wristband
  tidak terhubung. GSR berubah lambat (detik), jadi 20 Hz sudah cukup.
- Kabel diberi strain relief agar tidak tertarik saat melangkah.

## 2. Checklist sebelum merekam

1. Upload firmware Tahap 1, buka `pio device monitor` (log2file aktif otomatis).
2. Tekan `?` → pastikan `streaming=0` dan tidak ada pesan ERROR.
3. Tekan `s`, gerakkan kaki dan tekan FSR → nilai berubah. Tekan `s` lagi →
   `missed_ticks=0`.
4. Kamera video merekam seluruh tubuh dan kaki, frame rate ≥ 30 fps.
5. Tutup monitor lalu buka lagi agar sesi rekaman asli berada di file `.log` baru.

## 3. Sinkronisasi dengan video

Setiap sesi dimulai dan diakhiri dengan **hentakan sinkronisasi**:

1. Subjek berdiri diam ±3 detik.
2. Operator menghitung "3-2-1", subjek menghentakkan tumit **satu kali** dengan jelas
   di depan kamera, **bersamaan** operator menekan `m`.
3. Hentakan terlihat di video dan sebagai lonjakan akselerasi + FSR di data; kolom
   `marker` berubah pada saat yang sama. Selisih waktu keduanya dipakai di Tahap 3.

## 4. Label aktivitas operator

Tekan angka saat aktivitas **dimulai**. Label ini adalah catatan protokol, **bukan**
ground truth FoG — label FoG final dibuat di Tahap 3 dari video.

| Kode | Nama | Kapan ditekan |
|---|---|---|
| 0 | unlabeled | default / transisi |
| 1 | standing | berdiri diam |
| 2 | straight_walk | berjalan lurus |
| 3 | turning | mulai berbalik |
| 4 | doorway | melewati pintu / lorong sempit |
| 5 | dual_task_walk | berjalan sambil tugas kognitif (mis. hitung mundur 3-an) |
| 6 | gait_initiation | mulai melangkah dari diam |
| 7 | stopping | berhenti berjalan |
| 8 | calibration | trial kalibrasi |
| 9 | fog_observed_provisional | operator melihat kemungkinan FoG (sementara) |

## 5. Daftar trial per sesi

Satu trial = satu kali `s` (mulai) … `s` (berhenti). Urutan dan nama trial dicatat di
lembar kertas agar bisa dipetakan saat menjalankan `prepare_dataset.py`.

| Trial | Isi | Durasi |
|---|---|---|
| `T0_calib` | Label 8. Sensor diam di lantai 10 s (bias IMU); lalu dipakai, berdiri diam 10 s; FSR tanpa beban vs berdiri 1 kaki 5 s | ±40 s |
| `T1_straight` | Jalan lurus 10 m, balik, kembali; 3 kali | 1–2 menit |
| `T2_turn` | Berputar 360° di tempat, kiri lalu kanan, 2 kali tiap arah | ±1 menit |
| `T3_doorway` | Jalan melewati pintu, berbalik, kembali; 3 kali | 1–2 menit |
| `T4_dualtask` | Seperti T1 sambil hitung mundur 3-an | 1–2 menit |
| `T5_cue` | Seperti T1 dengan cue manual (`c`) di separuh lintasan; catat BPM di `--notes` | 1–2 menit |

Untuk pasien, catat status obat: `OFF` (sebelum dosis pagi) atau `ON` (±1 jam setelah).
FoG lebih sering muncul pada kondisi OFF.

## 6. Setelah merekam

```bash
python3 tools/prepare_dataset.py platformio-device-monitor-<stamp>.log \
    --subject S01 --condition OFF \
    --trial T0_calib,T1_straight,T2_turn,T3_doorway,T4_dualtask,T5_cue \
    --notes "ankle=R video=S01_OFF_20261129.mp4"
```

- Jumlah nama di `--trial` harus sama dengan jumlah sesi `s` di log.
- Periksa output: setiap trial harus `PASS`. Jika `CEK: ...`, lihat tabel di bawah dan
  pertimbangkan merekam ulang trial tersebut.
- File video diberi nama sama seperti di `--notes` dan disimpan bersama dataset
  (bukan di repo publik).

| `qc_notes` | Arti | Tindakan |
|---|---|---|
| `missed_ticks_high` | > 1% sampel hilang | cek kabel USB, rekam ulang |
| `long_gap` | jeda > 50 ms | cek koneksi Serial |
| `too_short` | trial < 5 s | kemungkinan `s` tertekan dua kali |
| `fsr_flat` | FSR tidak berubah | cek kabel / posisi FSR |
| `imu_saturation` | nilai mencapai ±8 g / ±500 °/s | catat; jika sering, Tahap selanjutnya pertimbangkan range lebih besar |
| `seq_not_monotonic` | urutan rusak | file log kemungkinan tercampur |
| `cue_no_ack` | cue diperintahkan tetapi wristband tidak pernah melapor motor ON | cek baterai/LED link wristband, rekam ulang |

## 7. Struktur dataset

```
dataset/
  logs/                       log mentah asli (jangan diedit)
  sessions/S01/*.csv          satu file per trial, kolom firmware + t_s
  sessions.csv                indeks: subjek, kondisi, trial, metrik kualitas, marker
```
