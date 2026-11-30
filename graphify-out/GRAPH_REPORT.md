# Graph Report - StrideCue  (2026-11-30)

## Corpus Check
- Corpus is ~9,021 words - fits in a single context window. You may not need a graph.

## Summary
- 151 nodes · 240 edges · 10 communities
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.86)
- Token cost: 70,587 input · 0 output

## Community Hubs (Navigation)
- System Design & Protocol
- Dataset Prep Tool
- Anklet Sensors & CSV Logging
- Anklet Main Loop
- Anklet-Wristband Link
- ESP-NOW Radio Layer
- Haptic Cue Engine
- Wristband Firmware & Protocol
- CSV Row Metadata
- Setup & Troubleshooting Docs

## God Nodes (most connected - your core abstractions)
1. `RowMeta` - 10 edges
2. `SensorSample` - 10 edges
3. `main()` - 9 edges
4. `Two-Device System Architecture` - 8 edges
5. `StrideCue (Beginner README)` - 7 edges
6. `Dataset Recording Protocol (Stage 2)` - 7 edges
7. `Anklet Device (ESP32 KAKI)` - 6 edges
8. `Wristband Device (ESP32 TANGAN)` - 6 edges
9. `handleCommand()` - 5 edges
10. `snapshot()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Hardware Testing Procedure` --semantically_similar_to--> `Serial Command Keys (s,c,x,+,-,m,0-9)`  [INFERRED] [semantically similar]
  docs/technical.md → README.md
- `Installation Options (VS Code / Linux CLI / Windows CLI)` --semantically_similar_to--> `PlatformIO + VS Code Setup (Windows)`  [INFERRED] [semantically similar]
  docs/technical.md → README.md
- `Wristband Device (ESP32 TANGAN)` --implements--> `Rhythmic Haptic Cueing`  [INFERRED]
  README.md → docs/technical.md
- `Rhythmic Haptic Cueing` --conceptually_related_to--> `Freezing of Gait (FoG)`  [INFERRED]
  docs/technical.md → README.md
- `Two-Device System Architecture` --references--> `Anklet Device (ESP32 KAKI)`  [INFERRED]
  docs/technical.md → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dataset Acquisition Pipeline (sample -> CSV -> log -> prepare_dataset -> dataset)** — docs_technical_sampling_100hz, docs_technical_csv_format, tools_prepare_dataset, docs_recording_protocol_qc_notes, docs_recording_protocol_dataset_structure [EXTRACTED 1.00]
- **FoG Ground-Truth Labeling Preparation** — docs_recording_protocol_video_sync_stomp, docs_recording_protocol_activity_labels, docs_recording_protocol_trial_list, docs_technical_fog_ai_model [INFERRED 0.85]
- **Wireless Haptic Cue Loop** — readme_anklet, readme_esp_now, readme_wristband, readme_vibration_motor, docs_technical_failsafe [INFERRED 0.85]

## Communities (10 total, 0 thin omitted)

### Community 0 - "System Design & Protocol"
Cohesion: 0.12
Nodes (25): Operator Activity Labels (0-9), Anklet Mounting & Axis Orientation, Dataset Recording Protocol (Stage 2), Video Sync Heel Stomp + Marker, ESP-NOW Auto Pairing, CSV Data Format (session,seq,t_us,...,cue,motor), Cue Failsafe (1 s link timeout, 30 s auto-stop), Planned FoG Detection AI Model (+17 more)

### Community 1 - "Dataset Prep Tool"
Cohesion: 0.16
Nodes (8): Dataset Folder Structure, Medication State ON/OFF, Trial List (T0_calib..T5_cue), main(), parse_log(), quality(), update_index(), write_session()

### Community 2 - "Anklet Sensors & CSV Logging"
Cohesion: 0.12
Nodes (11): printRow(), begin(), read(), SensorSample, ax, ay, az, fsr (+3 more)

### Community 3 - "Anklet Main Loop"
Cohesion: 0.25
Nodes (7): handleCommand(), loop(), printHelp(), printStatus(), sampleIfDue(), setup(), toggleStreaming()

### Community 4 - "Anklet-Wristband Link"
Cohesion: 0.17
Nodes (6): begin(), gsr(), motorOn(), sendState(), snapshot(), update()

### Community 5 - "ESP-NOW Radio Layer"
Cohesion: 0.18
Nodes (5): addPeer(), begin(), onRecv(), RecvHandler, update()

### Community 6 - "Haptic Cue Engine"
Cohesion: 0.21
Nodes (9): setBpm(), setPulseMs(), clampBpm(), clampPulse(), setMotor(), setParams(), start(), stop() (+1 more)

### Community 7 - "Wristband Firmware & Protocol"
Cohesion: 0.21
Nodes (5): makeHeader(), applyCommand(), loop(), readGsr(), sendStatus()

### Community 8 - "CSV Row Metadata"
Cohesion: 0.22
Nodes (9): RowMeta, cue, gsr, label, marker, motor, seq, session (+1 more)

### Community 9 - "Setup & Troubleshooting Docs"
Cohesion: 0.32
Nodes (8): QC Notes (missed_ticks_high, long_gap, cue_no_ack...), Installation Options (VS Code / Linux CLI / Windows CLI), PlatformIO Environments (anklet, wristband), Repository Structure, Troubleshooting Table, USB-Serial Drivers CP2102/CH340, PlatformIO + VS Code Setup (Windows), platformio==6.2.0

## Knowledge Gaps
- **18 isolated node(s):** `session`, `seq`, `tUs`, `label`, `marker` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 49 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RowMeta` connect `CSV Row Metadata` to `Anklet Sensors & CSV Logging`, `Anklet Main Loop`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Two-Device System Architecture` (e.g. with `Anklet Device (ESP32 KAKI)` and `ESP-NOW Wireless Link`) actually correct?**
  _`Two-Device System Architecture` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `session`, `seq`, `tUs` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `System Design & Protocol` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._
- **Why does `SensorSample` connect `Anklet Sensors & CSV Logging` to `Anklet Main Loop`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Anklet Sensors & CSV Logging` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `Two-Device System Architecture` connect `System Design & Protocol` to `Dataset Prep Tool`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._