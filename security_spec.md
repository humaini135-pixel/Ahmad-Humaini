# Security Specification — CBT MPLB Firestore Rules

## 1. Data Invariants
1. Setiap dokumen `exam_sessions/{sessionId}` wajib memiliki `sessionId` alfanumerik/strip yang cocok dengan path dokumen (`^[a-zA-Z0-9_-]+$`, panjang 8–64), `nisn` berupa digit angka, serta `createdAt` dan `updatedAt` menggunakan server timestamp (`request.time`).
2. Saat pembuatan sesi baru (`create`), status wajib `in_progress`, seluruh skor awal wajib `0`, `violationCount` wajib `0`, dan `isLockedByViolation` wajib `false`.
3. Identitas siswa (`studentName`, `studentClass`, `nisn`, `sessionId`) dan `createdAt` bersifat kekal (*immutable*) setelah dibuat.
4. Setelah sesi mencapai status terminal (`completed` atau `auto_submitted`), pembaruan klien diblokir (*terminal state locking*) kecuali oleh Admin terverifikasi.
5. Subkoleksi `violations/{violationId}` hanya dapat dibuat jika dokumen induk `exam_sessions/{sessionId}` ada dan masih berstatus `in_progress`, dengan `sessionId` yang cocok.
6. Operasi `list` dan `delete` pada `exam_sessions` dan `violations` hanya diizinkan untuk Admin terverifikasi (`isAdmin()` dengan `email_verified == true`).

## 2. Dirty Dozen Payloads (Target: PERMISSION_DENIED)
1. **Shadow Field Injection on Create**: Menambahkan field liar `isAdmin: true` pada payload create `exam_sessions/{id}`.
2. **Pre-scored Exam Creation**: Membuat sesi baru dengan `status: "completed"` dan `totalScore: 100`.
3. **Spoofed Timestamp**: Mengirim `createdAt` berupa string atau timestamp manual bukan `request.time`.
4. **Path ID Poisoning**: Menggunakan `sessionId` sepanjang > 128 karakter atau berisi karakter ilegal (`../admin`).
5. **Identity Mutation**: Mengubah `nisn` atau `studentName` saat `update` berlangsung.
6. **Post-Completion Tampering**: Mengubah `totalScore` atau `mcAnswers` setelah `status == "completed"`.
7. **Unverified Admin Email Spoof**: Mengakses `list /exam_sessions` dengan email cocok namun `email_verified: false`.
8. **Blanket List Scraping**: Mengirim query `list /exam_sessions` tanpa autentikasi admin.
9. **Orphaned Violation Log**: Membuat log di `/exam_sessions/tidak-ada/violations/v1`.
10. **Cross-Session Violation Mismatch**: Membuat log di `/exam_sessions/s1/violations/v1` dengan payload `sessionId: "s2"`.
11. **Violation Count Overflow**: Mengatur `violationCount: 99` atau negatif `-1`.
12. **Oversized Essay Payload**: Mengirim string sangat besar atau tipe data salah pada `studentName` (> 100 karakter).
