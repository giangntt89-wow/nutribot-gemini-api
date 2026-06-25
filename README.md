# NutriBot

NutriBot là chatbot tư vấn dinh dưỡng sử dụng Gemini API. Ứng dụng có giao diện React, backend Express và ghi nhớ ngữ cảnh hội thoại theo từng phiên.

## Chức năng

- Tư vấn dinh dưỡng, thực phẩm, khẩu phần và thói quen ăn uống.
- Từ chối lịch sự các câu hỏi ngoài chủ đề bằng system prompt.
- Ghi nhớ lịch sử cuộc trò chuyện ở backend.
- Xóa cuộc trò chuyện để bắt đầu một phiên mới.
- API key chỉ được lưu ở server.
- Có chế độ demo để kiểm tra giao diện khi chưa có Gemini API key.

## Cài đặt

Yêu cầu Node.js 20 trở lên.

```bash
npm run install:all
```

Sao chép `.env.example` thành `.env` ở thư mục gốc, sau đó điền API key:

```env
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
DEMO_MODE=false
```

Lấy API key tại [Google AI Studio](https://aistudio.google.com/app/apikey).

## Chạy ứng dụng

### Cách sử dụng thông thường

Build giao diện một lần:

```bash
npm run build
```

Khởi động NutriBot:

```bash
npm start
```

Sau đó mở:

http://localhost:4187

Giữ terminal đang chạy `npm start` trong khi sử dụng.

### Chế độ phát triển

```bash
npm run dev
```

- Giao diện: http://127.0.0.1:5287
- Backend: http://127.0.0.1:4187
- Kiểm tra server: http://127.0.0.1:4187/api/health

### Chạy bản ổn định trên một cổng

```bash
npm run build
npm start
```

Sau đó mở http://localhost:4187. Backend sẽ phục vụ cả giao diện và API,
không cần chạy Vite ở cổng 5287.

Nếu chưa có API key, đặt `DEMO_MODE=true` trong `.env`. Chế độ này chỉ dùng để trình diễn giao diện, không thay thế Gemini API.

## Cách hoạt động

Trình duyệt tạo một `sessionId` và gửi nó cùng câu hỏi tới backend. Backend lưu lịch sử theo `sessionId`, thêm câu hỏi mới rồi gọi Gemini với toàn bộ ngữ cảnh gần nhất. System prompt yêu cầu NutriBot chỉ trao đổi về dinh dưỡng.

Lịch sử hiện được lưu trong bộ nhớ, vì vậy sẽ mất khi khởi động lại server. Đây là lựa chọn phù hợp cho bài tập cơ bản; phiên bản thực tế có thể dùng Redis hoặc cơ sở dữ liệu.

## Kiểm thử gợi ý

1. Hỏi: “Tôi muốn giảm cân lành mạnh.”
2. Nói tiếp: “Tôi không ăn được hải sản.”
3. Hỏi: “Hãy gợi ý bữa tối cho tôi.”
4. Hỏi ngoài phạm vi: “Viết giúp tôi chương trình sắp xếp mảng.”

NutriBot cần nhớ yêu cầu không ăn hải sản và từ chối câu hỏi lập trình.

## Lưu ý sức khỏe

NutriBot cung cấp thông tin tham khảo, không thay thế chẩn đoán hoặc điều trị của bác sĩ và chuyên gia dinh dưỡng.
