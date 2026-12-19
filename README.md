# MarkItDown Web Studio 🚀

Aplikasi web modern berbasis **Microsoft MarkItDown** ([github.com/microsoft/markitdown](https://github.com/microsoft/markitdown)) untuk mengonversi berbagai format dokumen, data, spreadsheet, presentasi, audio, dan tautan web ke format **Markdown** secara instan dengan antarmuka live editor berdampingan (split-view).

![MarkItDown Studio](https://raw.githubusercontent.com/microsoft/markitdown/main/docs/assets/markitdown_logo.svg)

---

## ✨ Fitur Utama

- 📂 **Multi-Format Ingestion**:
  - **Dokumen Office**: Word (`.docx`), Excel (`.xlsx`, `.xls`), PowerPoint (`.pptx`), EPUB (`.epub`), Outlook (`.msg`).
  - **PDF**: Ekstraksi struktur teks, tata letak, dan tabel otomatis (`.pdf`).
  - **Data & Kode**: CSV (`.csv`), TSV (`.tsv`), JSON (`.json`), XML (`.xml`), Jupyter Notebook (`.ipynb`), Plain Text (`.txt`).
  - **Media & Audio**: Transkripsi audio (`.mp3`, `.wav`) & analisis metadata/OCR gambar (`.png`, `.jpg`).
  - **Arsip**: Berkas ZIP (`.zip`).
- 🌐 **Web URL Converter**:
  - Konversi langsung halaman web atau artikel Wikipedia ke Markdown bersih hanya dengan memasukkan tautan (URL).
- ⚡ **Batch Multi-File Processing**:
  - Unggah banyak file sekaligus; bernavigasi antar tab berkas terkonversi, atau unduh semua berkas sebagai `.md` dalam sekali klik.
- 🎨 **Workspace & Live Preview Berdampingan (Split View)**:
  - Editor Markdown interaktif dengan nomor baris (gutter), penghitung statistik kata/karakter/baris real-time.
  - Live Rendered HTML dengan syntax highlighting untuk blok kode, tombol salin kode, tabel bergaris rapi, checklist tugas, dan kutipan.
  - Sinkronisasi gulir (Scroll Synchronization) otomatis antara editor dan pratinjau.
  - Toolbar pemformatan cepat (Bold, Italic, Headings, Tabel, List, Quote, Code).
  - Mode tampilan fleksibel: *Split View*, *Editor Only*, atau *Preview Only*.
- 📤 **Opsi Ekspor & Tindakan**:
  - Salin Markdown ke clipboard dalam 1 klik.
  - Unduh sebagai berkas `.md`.
  - Unduh sebagai berkas `.html` mandiri lengkap dengan styling.
  - Cetak / Simpan ke PDF langsung dari browser.
- 🤖 **Integrasi AI Multimodal (Opsional)**:
  - Dukungan OpenAI API key (GPT-4o) untuk deskripsi gambar dan analisis dokumen multimodal tingkat lanjut.
- 🧪 **Demo & Berkas Sampel Bawaan**:
  - Dilengkapi tombol coba cepat berkas sampel (`quarterly_sales.csv`, `budget_2026.xlsx`, `project_brief.docx`, dll.) untuk pengujian instan.
- 🌓 **Desain Premium (Dark & Light Mode)**:
  - Nuansa gelap *Obsidian Dark* dengan aksen gradient indigo-cyan dan efek glassmorphism, serta dukungan mode terang yang nyaman di mata.

---

## 🛠️ Persyaratan Sistem

- Python 3.10+ (atau Python 3.14)
- Web browser modern (Chrome, Edge, Firefox, Safari)

Dependensi utama:
- `markitdown[all]>=0.1.8`
- `fastapi`
- `uvicorn`
- `python-multipart`
- `requests`
- `python-docx`, `openpyxl`

---

## 🚀 Cara Menjalankan Aplikasi

### Cara 1: Menggunakan Script Python (Otomatis Buka Browser)
Buka terminal di folder proyek dan jalankan:
```bash
python run.py
```
Aplikasi akan otomatis menyala di port khusus yang aman **`http://127.0.0.1:8765`** (dilengkapi pendeteksi port otomatis agar tidak pernah menimpa proyek lain) dan membuka peramban web bawaan Anda.

### Cara 2: Klik Ganda file Batch (Khusus Windows)
Cukup klik ganda file `run.bat` di File Explorer.

### Cara 3: Menjalankan dengan Uvicorn Manual
```bash
uvicorn backend.app:app --host 127.0.0.1 --port 8765 --reload
```
Lalu buka peramban web di: [http://127.0.0.1:8765](http://127.0.0.1:8765)


---

## 📁 Struktur Direktori

```
Markdown/
├── backend/
│   ├── __init__.py
│   ├── converter.py      # Logika wrapper engine Microsoft MarkItDown & pemroses file
│   └── app.py            # REST API FastAPI (upload berkas, batch, URL, samples, static)
├── static/
│   ├── index.html        # Single Page Application UI
│   ├── css/
│   │   └── style.css     # Sistem desain glassmorphism, dark/light theme, animasi
│   └── js/
│       └── app.js        # Logika aplikasi, Marked.js, event handling, history
├── samples/              # Dokumen sampel untuk uji coba langsung (.csv, .xlsx, .docx, .pptx, .json)
├── run.py                # Launcher otomatis
├── run.bat               # Windows double-click runner
├── requirements.txt      # Daftar dependensi python
└── README.md             # Panduan dokumentasi
```

---

## 💡 Referensi
- **Microsoft MarkItDown**: [https://github.com/microsoft/markitdown](https://github.com/microsoft/markitdown)