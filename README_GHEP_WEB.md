# Gói Mã Nguồn & Dữ Liệu Hoàn Chỉnh: Khám Phá Hệ Mặt Trời 3D

Tài liệu này tổng hợp đầy đủ dữ liệu, mã nguồn và hướng dẫn ghép nối module **Khám Phá Hệ Mặt Trời 3D** vào một website hoàn chỉnh mà vẫn giữ nguyên toàn bộ yêu cầu từ đầu đến nay.

## 1. Toàn bộ Tính năng & Yêu cầu Đã Tích Hợp
1. **Không gian Vũ trụ 3D Tương tác (`src/components/SolarSystemCanvas.tsx`)**:
   - Nền tối vũ trụ huyền bí lấy cảm hứng từ Dải Ngân Hà (Milky Way) + hệ thống hạt **Sao băng bay ngẫu nhiên** + **Hiệu ứng ống kính động (Dynamic Lens Flare)** cho Mặt Trời.
   - 9 thiên thể (Mặt Trời & 8 hành tinh) dựng thủ công bằng texture PBR (`src/utils/proceduralTextures.ts`), chuyển động quỹ đạo mượt mà, phóng to khi di chuột, 2 chế độ **Quỹ đạo 3D** và **Thứ tự & Kích cỡ mô phỏng**.
   - **Mặt cắt cấu trúc bên trong 3D (Interior Cutaway)**: Xem rõ Lõi trong, Lõi ngoài, Lớp phủ (Manti), Vỏ/Tầng mây của từng hành tinh.
   - **Mô phỏng 6 Sứ mệnh Không gian NASA/ESA** (`Perseverance`, `Parker Solar Probe`, `MESSENGER`, `Juno`, `Cassini–Huygens`, `Voyager 2`) với đường bay chuyển tiếp thời gian thực và camera bám tàu.
2. **Góc nhìn Phi hành gia & Chiến đấu Diệt Quái vật (`src/components/AstronautSurfaceView.tsx`, `src/utils/evaCombatEntities.ts`)**:
   - Quan sát từ **bên trong mũ bảo hộ phi hành gia**, điều khiển di chuyển (WASD/Phím mũi tên/Cảm ứng), nhảy và dùng động cơ phản lực **Jetpack (Space)** theo gia tốc trọng trường `g` thực của từng hành tinh.
   - Thu thập 3 mẫu vật khoa học trên mỗi thiên thể + **Thử thách chiến đấu 3 đợt** với súng Plasma 3D góc nhìn thứ nhất tiêu diệt *Nhện Đá*, *Sứa Bão Từ* và trùm *Khổng Lồ Tinh Thể* (có thể bật/tắt sang chế độ Hòa bình bất cứ lúc nào).
3. **Thông tin Khoa học NASA & Phòng thí nghiệm Giáo dục (`src/components/PlanetDetailDrawer.tsx`, `ComparisonLab.tsx`, `CosmicPhenomenaView.tsx`, `SpaceMissionGame.tsx`)**:
   - Thông số chính xác theo nguồn **NASA / JPL / IAU**, cân nặng & tuổi tương tác theo vật lý THCS/THPT, so sánh tỉ lệ, tiến hóa hình thành Hệ Mặt Trời & hiện tượng vũ trụ, cùng trò chơi giải mã thiên văn học.
4. **Cổng Liên kết Chia sẻ & Ghép nối Web (`src/components/PortalDirectory.tsx`, `src/utils/appRouting.ts`)**:
   - Đường dẫn hash cố định (`#/kham-pha/<hanh-tinh>`, `#/phi-hanh-gia/<hanh-tinh>`, `#/hien-tuong`, `#/so-sanh`, `#/thu-thach`, `#/cong-ket-noi`) không lỗi liên kết hỏng khi chia sẻ hoặc nhúng vào web tổng.

## 2. Hai Cách Ghép Với Code Khác Để Tạo Web Hoàn Chỉnh

### Cách 1: Nhúng nhanh vào bất kỳ HTML / Web sẵn có (Nhanh nhất)
- Build dự án thành thư mục tĩnh `dist/` bằng lệnh `npm run build` hoặc dùng link trực tiếp:
  - Nhúng khung `<iframe>` trỏ tới URL triển khai kèm hash route (ví dụ `#/kham-pha`, `#/phi-hanh-gia/mars`).
  - Hoặc chép toàn bộ thư mục `dist/` đặt vào một thư mục con trên host của bạn (ví dụ `/he-mat-troi/`) và gắn thẻ `<a href="/he-mat-troi/#/kham-pha">`.

### Cách 2: Ghép trực tiếp vào Dự án React / Vite / TypeScript khác
1. Cài các thư viện cần thiết trong `package.json`:
   ```bash
   npm install react react-dom three lucide-react
   npm install -D @types/three typescript tailwindcss @tailwindcss/vite
   ```
2. Sao chép thư mục `src/` (`data/solarSystemData.ts`, `utils/*`, `components/*`, `App.tsx`, `index.css`).
3. Nhúng `<App />` như một route/trang con trong router của web tổng, hoặc import riêng từng thành phần như `<SolarSystemCanvas />`, `<AstronautSurfaceView />`, hay dữ liệu từ `src/data/solarSystemData.ts`.
