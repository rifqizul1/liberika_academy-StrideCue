#!/usr/bin/env python3
"""StrideCue Tahap 2 — ubah log Serial Monitor (log2file) menjadi dataset per sesi.

Contoh:
  python3 tools/prepare_dataset.py platformio-device-monitor-261129-101500.log \
      --subject S01 --condition OFF --trial T0_calib,T1_straight,T2_turn

Hasil (default folder dataset/):
  dataset/logs/<log asli>                         salinan log mentah (provenance)
  dataset/sessions/<subject>/<file>.csv           satu file per sesi rekaman
  dataset/sessions.csv                            indeks + metrik kualitas tiap sesi

Hanya memakai pustaka standar Python.
"""
import argparse
import csv
import re
import shutil
import statistics
import sys
from pathlib import Path

HEADER = "session,seq,t_us,ax,ay,az,gx,gy,gz,fsr,gsr,label,marker,cue,motor"
COLUMNS = HEADER.split(",")
FLOAT_COLS = {"ax", "ay", "az", "gx", "gy", "gz"}

# Harus sama dengan firmware (src/config.h) dan konfigurasi MPU6050.
SAMPLE_PERIOD_US = 10_000
ACCEL_LIMIT = 8 * 9.80665 * 0.999      # ±8 g, m/s^2
GYRO_LIMIT = 500 * 3.14159265 / 180 * 0.999  # ±500 °/s, rad/s
ADC_MAX = 4095

# Label aktivitas operator (lihat docs/recording_protocol.md).
LABELS = {
    0: "unlabeled", 1: "standing", 2: "straight_walk", 3: "turning",
    4: "doorway", 5: "dual_task_walk", 6: "gait_initiation", 7: "stopping",
    8: "calibration", 9: "fog_observed_provisional",
}

# Batas kualitas DATA (bukan threshold FoG).
QC_MAX_MISSED_RATIO = 0.01   # maksimal 1% tick hilang
QC_MAX_GAP_US = 5 * SAMPLE_PERIOD_US
QC_MIN_DURATION_S = 5.0

INDEX_FIELDS = [
    "file", "subject", "condition", "trial", "source_log", "block",
    "fw_session", "samples", "duration_s", "rate_hz", "dt_mean_us",
    "dt_std_us", "dt_max_us", "missed_ticks", "missed_ratio", "seq_errors",
    "accel_sat", "gyro_sat", "fsr_sat", "fsr_min", "fsr_max", "gsr_missing_ratio",
    "labels", "markers", "marker_times_s", "cue_ratio", "bad_lines",
    "qc_pass", "qc_notes", "notes",
]

SAFE_ID = re.compile(r"^[A-Za-z0-9_-]+$")


def parse_log(path):
    """Kembalikan daftar blok; satu blok = baris data setelah satu header CSV."""
    blocks, current, bad = [], None, 0
    with open(path, encoding="utf-8", errors="replace") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line == HEADER:
                current = {"rows": [], "bad": 0}
                blocks.append(current)
                continue
            if current is None:
                bad += 1  # sampah boot / data sebelum header
                continue
            parts = line.split(",")
            if len(parts) != len(COLUMNS):
                current["bad"] += 1
                continue
            try:
                row = {c: (float(v) if c in FLOAT_COLS else int(v))
                       for c, v in zip(COLUMNS, parts)}
            except ValueError:
                current["bad"] += 1
                continue
            current["rows"].append(row)
    return [b for b in blocks if b["rows"]], bad


def quality(rows, bad_lines):
    n = len(rows)
    t0 = rows[0]["t_us"]
    dts = [b["t_us"] - a["t_us"] for a, b in zip(rows, rows[1:])]
    seq_steps = [b["seq"] - a["seq"] for a, b in zip(rows, rows[1:])]
    missed = sum(s - 1 for s in seq_steps if s > 1)
    seq_errors = sum(1 for s in seq_steps if s < 1)
    duration = (rows[-1]["t_us"] - t0) / 1e6

    marker_times, prev = [], rows[0]["marker"]
    for r in rows[1:]:
        if r["marker"] != prev:
            marker_times.append(round((r["t_us"] - t0) / 1e6, 3))
            prev = r["marker"]

    fsr = [r["fsr"] for r in rows]
    q = {
        "samples": n,
        "duration_s": round(duration, 3),
        "rate_hz": round((n - 1) / duration, 2) if duration > 0 else 0,
        "dt_mean_us": round(statistics.fmean(dts), 1) if dts else 0,
        "dt_std_us": round(statistics.pstdev(dts), 1) if dts else 0,
        "dt_max_us": max(dts) if dts else 0,
        "missed_ticks": missed,
        "missed_ratio": round(missed / (n + missed), 5),
        "seq_errors": seq_errors,
        "accel_sat": sum(1 for r in rows if max(abs(r["ax"]), abs(r["ay"]), abs(r["az"])) >= ACCEL_LIMIT),
        "gyro_sat": sum(1 for r in rows if max(abs(r["gx"]), abs(r["gy"]), abs(r["gz"])) >= GYRO_LIMIT),
        "fsr_sat": sum(1 for v in fsr if v >= ADC_MAX),
        "fsr_min": min(fsr),
        "fsr_max": max(fsr),
        # gsr = -1: wristband tidak terhubung (GSR dibaca di wristband)
        "gsr_missing_ratio": round(sum(1 for r in rows if r["gsr"] < 0) / n, 4),
        "labels": "|".join(LABELS.get(l, str(l)) for l in sorted({r["label"] for r in rows})),
        "markers": len(marker_times),
        "marker_times_s": "|".join(map(str, marker_times)),
        "cue_ratio": round(sum(r["cue"] for r in rows) / n, 4),
        "bad_lines": bad_lines,
    }
    notes = []
    if q["missed_ratio"] > QC_MAX_MISSED_RATIO:
        notes.append("missed_ticks_high")
    if q["dt_max_us"] > QC_MAX_GAP_US:
        notes.append("long_gap")
    if seq_errors:
        notes.append("seq_not_monotonic")
    if duration < QC_MIN_DURATION_S:
        notes.append("too_short")
    if q["fsr_max"] == q["fsr_min"]:
        notes.append("fsr_flat")
    if q["accel_sat"] or q["gyro_sat"]:
        notes.append("imu_saturation")
    if any(r["cue"] for r in rows) and not any(r["motor"] for r in rows):
        notes.append("cue_no_ack")  # cue diperintahkan, wristband tak pernah lapor motor ON
    q["qc_pass"] = int(not notes)
    q["qc_notes"] = "|".join(notes)
    return q


def write_session(path, rows):
    t0 = rows[0]["t_us"]
    with open(path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(COLUMNS + ["t_s"])
        for r in rows:
            w.writerow([r[c] for c in COLUMNS] + [f"{(r['t_us'] - t0) / 1e6:.6f}"])


def update_index(index_path, new_entries):
    entries = {}
    if index_path.exists():
        with open(index_path, newline="") as f:
            for row in csv.DictReader(f):
                entries[row["file"]] = row
    for e in new_entries:
        entries[e["file"]] = e  # proses ulang log yang sama = timpa barisnya
    with open(index_path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=INDEX_FIELDS)
        w.writeheader()
        for key in sorted(entries):
            w.writerow({k: entries[key].get(k, "") for k in INDEX_FIELDS})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("log", type=Path, help="file .log dari pio device monitor (log2file)")
    ap.add_argument("--subject", required=True, help="ID pseudonim, mis. S01 (jangan nama asli)")
    ap.add_argument("--condition", default="NA", help="mis. OFF, ON (status obat), HC (kontrol sehat)")
    ap.add_argument("--trial", required=True,
                    help="nama trial; satu nama, atau daftar dipisah koma sesuai urutan sesi di log")
    ap.add_argument("--notes", default="", help="catatan bebas")
    ap.add_argument("--out", type=Path, default=Path("dataset"))
    args = ap.parse_args()

    trials = [t.strip() for t in args.trial.split(",")]
    for value in [args.subject, args.condition, *trials]:
        if not SAFE_ID.match(value):
            sys.exit(f"ID tidak valid: {value!r} (hanya huruf, angka, _ dan -)")
    if not args.log.is_file():
        sys.exit(f"File tidak ditemukan: {args.log}")

    blocks, stray = parse_log(args.log)
    if not blocks:
        sys.exit("Tidak ada sesi data di log (apakah streaming sudah dimulai dengan 's'?)")
    if len(trials) > 1 and len(trials) != len(blocks):
        sys.exit(f"Log berisi {len(blocks)} sesi, tetapi --trial memberi {len(trials)} nama")

    logs_dir = args.out / "logs"
    sess_dir = args.out / "sessions" / args.subject
    logs_dir.mkdir(parents=True, exist_ok=True)
    sess_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(args.log, logs_dir / args.log.name)

    stamp = re.sub(r"^platformio-device-monitor-", "", args.log.stem)
    entries = []
    for i, block in enumerate(blocks, start=1):
        rows = block["rows"]
        trial = trials[i - 1] if len(trials) > 1 else trials[0]
        suffix = "" if len(trials) > 1 or len(blocks) == 1 else f"_b{i:02d}"
        name = f"{args.subject}_{args.condition}_{trial}{suffix}_{stamp}.csv"
        write_session(sess_dir / name, rows)
        q = quality(rows, block["bad"])
        entries.append({
            "file": f"sessions/{args.subject}/{name}", "subject": args.subject,
            "condition": args.condition, "trial": trial, "source_log": args.log.name,
            "block": i, "fw_session": rows[0]["session"], "notes": args.notes, **q,
        })
        status = "PASS" if q["qc_pass"] else f"CEK: {q['qc_notes']}"
        print(f"[{i}] {name}: {q['samples']} sampel, {q['duration_s']} s, "
              f"{q['rate_hz']} Hz, missed={q['missed_ticks']}, markers={q['markers']} -> {status}")

    update_index(args.out / "sessions.csv", entries)
    if stray:
        print(f"Catatan: {stray} baris sebelum header diabaikan (output boot).")
    print(f"Indeks diperbarui: {args.out / 'sessions.csv'}")


if __name__ == "__main__":
    main()
