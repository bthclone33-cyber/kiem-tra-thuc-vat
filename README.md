# Kiểm tra trực tuyến KHTN 6 — Chủ đề Thực vật

Website kiểm tra **10 câu trắc nghiệm + 2 câu tự luận** về **thực vật** (KHTN 6), có xáo trộn đề theo
từng học sinh, giới hạn thời gian, theo dõi hành vi làm bài (chuyển tab, copy/paste, thời gian trả lời
từng câu), bảng điều khiển giáo viên với **cờ nghi ngờ gian lận** và **hệ thống phát hiện đạo văn**
cho phần tự luận (chỉ gợi ý, không tự kết luận).

## 1. Cài đặt

Yêu cầu: Node.js >= 16.

```bash
cd kttn6-exam
npm install
npm start
```

Server chạy tại `http://localhost:3000`.

- Trang học sinh: `http://localhost:3000/index.html`
- Trang giáo viên: `http://localhost:3000/teacher.html`
- Mật khẩu giáo viên mặc định: `giaovien123`
  (đổi bằng biến môi trường `TEACHER_PASSWORD`, ví dụ: `TEACHER_PASSWORD=matkhaumoi npm start`)
- Thời gian làm bài mặc định: 30 phút cho 10 câu trắc nghiệm + 2 câu tự luận
  (chỉnh hằng số `TIME_LIMIT_SECONDS` trong `server.js`)

## 2. Cấu trúc thư mục

```
kttn6-exam/
├── server.js              # Backend Express: API học sinh + giáo viên
├── questions.js            # Ngân hàng 10 câu trắc nghiệm + 2 câu tự luận
├── utils/
│   ├── shuffle.js          # Xáo trộn Fisher-Yates
│   ├── risk.js             # Thuật toán tính điểm rủi ro gian lận (hành vi)
│   └── plagiarism.js       # Thuật toán phát hiện đạo văn (so sánh văn bản tự luận)
├── data/
│   └── submissions.json    # Nơi lưu kết quả bài làm (tự tạo khi chạy)
└── public/
    ├── index.html           # Giao diện học sinh
    ├── teacher.html          # Giao diện giáo viên
    ├── css/style.css
    └── js/
        ├── exam.js           # Logic làm bài (trắc nghiệm + tự luận), đếm giờ, theo dõi hành vi
        └── teacher.js         # Logic bảng điều khiển giáo viên + báo cáo đạo văn
```

## 3. Phần tự luận

2 câu hỏi tự luận (id 101–102, xem `questions.js`):

1. Trình bày các đặc điểm chung của thực vật và giải thích vì sao thực vật có vai trò quan trọng
   đối với sự sống trên Trái Đất.
2. Mô tả cấu tạo cơ bản của một cây có hoa và nêu chức năng chính của từng bộ phận.
3. So sánh sinh sản bằng bào tử và sinh sản bằng hạt ở thực vật, đồng thời cho ví dụ về mỗi hình thức.

Câu tự luận **không có đáp án đúng cố định** nên không được chấm điểm tự động — điểm `score10` hiển
thị cho học sinh chỉ tính trên 10 câu trắc nghiệm. Giáo viên xem và chấm phần tự luận thủ công trong
bảng điều khiển (mục "Phần tự luận" ở chi tiết từng bài làm).

## 4. Hệ thống phát hiện đạo văn (phần tự luận)

Cài trong `utils/plagiarism.js`, hoạt động hoàn toàn phía server, không cần thư viện ngoài:

1. **Chuẩn hoá văn bản**: chữ thường, bỏ dấu câu, gộp khoảng trắng thừa.
2. **So khớp cụm từ (n-gram)**: băm văn bản thành các cụm 5 từ liên tiếp ("shingle"), tính hệ số
   **Jaccard** giữa hai tập shingle → bắt tốt các đoạn copy gần như nguyên văn.
3. **So khớp nội dung (cosine similarity)**: tính tần suất từ (bag-of-words) và độ tương đồng cosine
   → bắt được cả trường hợp đảo câu/đảo ý nhưng dùng lại gần như nguyên bộ từ ngữ.
4. **Điểm tương đồng cuối** = 0.6 × Jaccard + 0.4 × cosine, phân theo 3 mức: Thấp (< 45%),
   Trung bình (45–70%), Cao (≥ 70%). Bài trả lời dưới 8 từ không được đối chiếu (độ tin cậy thấp).

Hai chỗ dùng thuật toán này:

- **Khi nộp bài**: hệ thống đối chiếu nhanh bài của học sinh vừa nộp với các bài đã nộp trước đó,
  lưu kèm kết quả vào bài làm (`essayPlagiarism`) để hiển thị trong chi tiết từng học sinh.
- **API `/api/teacher/plagiarism-report`**: quét lại **toàn bộ** các cặp học sinh theo dữ liệu mới
  nhất mỗi lần giáo viên bấm "🔍 Kiểm tra đạo văn" trên bảng điều khiển — đảm bảo kết quả đối xứng
  (không phụ thuộc ai nộp bài trước/sau) và luôn cập nhật. Giao diện hiển thị từng cặp nghi ngờ kèm
  % tương đồng và **bôi vàng cụm từ trùng khớp** để giáo viên đối chiếu nhanh mà không cần đọc lại
  toàn bộ hai bài.

⚠️ Đây chỉ là công cụ **hỗ trợ** — hai học sinh học chung tài liệu, được thầy cô giảng theo cùng một
cách diễn đạt... cũng có thể khiến bài làm có nhiều điểm tương đồng. Điểm số cao có nghĩa là "cần đọc
kỹ và đối chiếu trực tiếp", không phải bằng chứng kết luận.

## 5. Cơ chế chống gian lận & bảo mật đề (phần trắc nghiệm)

- Mỗi học sinh khi bắt đầu bài thi sẽ được **server** xáo trộn ngẫu nhiên thứ tự 10 câu hỏi
  và thứ tự 4 đáp án của từng câu (thứ tự 2 câu tự luận cũng được xáo trộn). Việc xáo trộn diễn ra
  ở backend, đáp án đúng không bao giờ được gửi về trình duyệt cho tới khi nộp bài.
- Trong lúc làm bài, hệ thống ghi nhận:
  - Số lần chuyển tab / rời khỏi cửa sổ (`visibilitychange`)
  - Số lần copy / paste / cut (áp dụng cho cả phần trắc nghiệm và tự luận)
  - Thời gian trả lời/viết từng câu (tính từ lúc câu hỏi hiển thị tới lúc chuyển sang câu khác)
- Khi nộp bài, server tính **điểm rủi ro gian lận (0–100)** dựa trên các tín hiệu trên
  (xem chi tiết thuật toán trong `utils/risk.js`). Điểm số chỉ dùng để **gắn cờ** bài làm
  cần giáo viên xem lại, **không tự động kết luận** học sinh gian lận, và học sinh
  không nhìn thấy cờ này hay kết quả đối chiếu đạo văn — chỉ giáo viên mới thấy trong bảng điều khiển.

## 6. Ảnh xác nhận danh tính (chụp lúc bắt đầu bài thi)

Trước khi vào làm bài, học sinh được yêu cầu chụp **một ảnh duy nhất** qua webcam (không ghi video, không
chụp lặp lại trong lúc thi). Ảnh được gửi lên server ngay khi bấm "Bắt đầu làm bài" và lưu tại
`data/photos/<sessionId>.jpg`.

- Học sinh có thể **bỏ qua** bước này (máy không có camera, camera hỏng, không cấp quyền...) — bài thi vẫn
  diễn ra bình thường, chỉ là giáo viên sẽ thấy "Không có ảnh xác nhận" ở phần chi tiết.
- Ảnh **chỉ giáo viên xem được** (yêu cầu mật khẩu giáo viên), không public, không hiển thị lại cho học
  sinh. Bảng điều khiển giáo viên hiển thị ảnh nhỏ ở đầu mỗi dòng và ảnh lớn hơn trong modal chi tiết —
  bấm vào ảnh nhỏ để xem phóng to.
- Đây là công cụ **đối chiếu thủ công**: hệ thống không có nhận diện khuôn mặt, không tự động so sánh
  hay kết luận gì — giáo viên tự nhìn ảnh và đối chiếu bằng mắt xem có đúng là học sinh đó không.
- ⚠️ Vì học sinh là trẻ vị thành niên, nếu triển khai thực tế nên có sự đồng ý của phụ huynh/nhà trường về
  việc chụp ảnh, và cần dọn ảnh cũ định kỳ (ảnh trong `data/photos/` không tự xoá).

## 7. Ghi chú triển khai thực tế

- Đây là bản triển khai tham khảo cho quy mô lớp học (lưu trạng thái phiên đang làm bài
  trong bộ nhớ server, lưu kết quả cuối cùng vào file JSON). Nếu triển khai cho quy mô lớn
  hơn hoặc nhiều máy chủ, nên thay bằng cơ sở dữ liệu thực (PostgreSQL/MongoDB) và
  Redis/DB cho phiên làm bài.
- Thuật toán đạo văn hiện chạy trên toàn bộ `data/submissions.json` mỗi lần gọi báo cáo — phù hợp
  quy mô một vài lớp học. Với số lượng bài rất lớn, nên lưu sẵn vector/shingle trong DB và tính
  incremental thay vì quét lại từ đầu mỗi lần.
- Mật khẩu giáo viên hiện là một chuỗi đơn giản, phù hợp cho một lớp học. Nếu dùng cho
  nhiều giáo viên/nhiều lớp, nên bổ sung hệ thống tài khoản thực sự (đăng nhập riêng từng
  giáo viên, mã hoá mật khẩu, v.v.).
