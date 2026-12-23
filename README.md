# ProjectFlow

**ProjectFlow** adalah aplikasi manajemen proyek dan *task* (*full-stack*) berbasis web dengan antarmuka **Kanban Board** interaktif. Dibangun untuk membantu tim maupun individu mengelola *workspace*, *project*, dan alur kerja tugas secara terstruktur.

## Fitur Utama
- **Autentikasi Pengguna**: Register, Login, dan proteksi *route* menggunakan JWT & Cookie-parser, lengkap dengan *hashing* password menggunakan `bcrypt`.
- **Manajemen Workspace & Project**: Buat dan kelola banyak *workspace* serta *project* dalam satu dasbor terpusat.
- **Kanban Board Interaktif**: Pantau dan ubah status tugas (`To Do`, `In Progress`, `In Review`, `Done`) serta atur tingkat prioritas (`Low`, `Medium`, `High`, `Urgent`).
- **Validasi Data**: Validasi *input* di sisi backend menggunakan `Zod` untuk menjaga konsistensi data.

## Tech Stack

**Backend:**
- Node.js & Express.js
- Prisma ORM v6
- MySQL (`projectflow_db`)
- Zod, bcrypt, jsonwebtoken, cookie-parser

**Frontend:**
- React & Vite
- React Router
- Axios
- Lucide-react

## Cara Menjalankan Secara Lokal

### 1. Clone Repositori
```bash
git clone [https://github.com/Rizkyanargya/projectflow.git](https://github.com/Rizkyanargya/projectflow.git)
cd projectflow
