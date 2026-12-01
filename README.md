# 🐳 Hành trình Cá Voi Xanh

Trò chơi mô phỏng 3D giúp học sinh tiểu học học **kỹ năng bơi sinh tồn và phòng chống đuối nước**, do Thể Thao Học Đường Cá Voi Xanh (Kon Tum) phát triển. Kiến thức được làm thành trò chơi: trẻ chạm, ném phao, nghe Cá Voi Xanh nói, gần như không cần đọc chữ.

## Chạy trên máy

```bash
npm install
npm run dev        # http://localhost:3000
```

| Lệnh | Việc |
|---|---|
| `npm run verify` | Kiểm tra kiểu + chạy test + build (chạy trước khi commit) |
| `npm test` | Test luật chơi và nội dung (`node:test`) |
| `npm run build` | Build web tĩnh vào `dist/` |
| `npm run giong-doc:kiem-tra` | Liệt kê lời thoại chưa thu giọng |
| `npm run giong-doc` | Thu giọng còn thiếu bằng Gemini TTS (cần `GEMINI_API_KEY` trong `.env`) |
| `npm run giong-doc -- --xuat-noi-dung` | Ghi `docs/noi-dung-loi-thoai.md` cho giáo viên duyệt |

App là **web tĩnh**: không cần server hay khoá API khi chạy. Lời thoại chưa thu giọng được đọc bằng giọng tiếng Việt của trình duyệt.

## Cấu trúc

```
src/
├── levels/levels.ts       # Bản đồ hành trình: chặng → màn chơi (choi-duoc / sap-ra-mat)
├── data/
│   ├── education.ts       # Kỹ năng, nhãn 3D (có hình), câu hỏi thử thách
│   ├── tutorialSteps.ts   # 6 bước hướng dẫn có giọng đọc
│   └── voiceLines.ts      # Danh sách mọi câu Cá Voi Xanh nói
├── game/challenge.ts      # Luật Thử thách nhanh (bộ câu, thời gian, điểm, sao)
├── scene/                 # Bể bơi 3D (three.js, tải sau khi giao diện hiện)
├── components/            # Giao diện: thanh điều khiển trẻ / giáo viên, thử thách, hồ sơ
├── hooks/useTeacherMode.ts
└── utils/voiceoverPlayer.ts   # Phát WAV thu sẵn, thiếu thì dùng giọng trình duyệt
public/audio/voiceover/    # WAV + manifest.json (mã băm lời thoại)
scripts/tao-giong-doc.ts   # Thu giọng Gemini TTS
```

## Chế độ giáo viên

Giữ nút 🧑‍🏫 trên thanh đầu khoảng 1 giây để bật/tắt. Chế độ này hiện thêm góc camera, thanh tốc độ, gợn sóng, xuyên nước, ẩn/hiện nhãn và rung. Trẻ chỉ thấy các nút to có hình.

## Thêm một màn chơi mới

1. Thêm/sửa màn trong `src/levels/levels.ts` (chặng, hình, lời giới thiệu).
2. Làm trò chơi cho màn đó, đổi `status` thành `choi-duoc`.
3. `npm run giong-doc` để thu giọng các câu mới, `npm run verify`.

## ⚠️ Nội dung an toàn

Mọi lời thoại, câu hỏi và mẹo là kiến thức an toàn tính mạng, đang ở trạng thái **chờ giáo viên duyệt** (`review: 'cho-duyet'`). Giáo viên duyệt theo `docs/noi-dung-loi-thoai.md` trước khi phát hành.
