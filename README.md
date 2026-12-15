# LuckyWin Demo 🎲

Website sảnh game **LuckyWin** tự dựng (Node.js thuần, không cần cài gói ngoài) gồm:

- **Trang chủ** theo phong cách sảnh game tối màu: thanh điều hướng có **mega dropdown menu** nhiều cột (LuckyWin, Xổ số, Casino, Nổ hũ, Bắn cá, Thể thao, Game bài, Đá gà, Ưu đãi, Hỗ trợ), hero carousel, lưới game nổi bật có bộ lọc theo sảnh, thẻ xổ số đếm ngược có artwork riêng, sảnh casino với minh họa thẻ bài/vòng quay/xúc xắc, sảnh Bắn cá với 8 phòng bắn cá, thể thao, ưu đãi, tải app (QR minh họa), nhà cung cấp, footer có cảnh báo 18+.
- **Game LuckyWin Tài Xỉu 3D** (`/game`): vòng cược thời gian thực 15 giây đặt cược + 5 giây lắc, xúc xắc 3D, cược **Tài / Xỉu / Bão** và **cược tổng chính xác**, lịch sử phiên, bảng cầu, thống kê tần suất, hủy cược, âm thanh, hiệu ứng thắng.
- **Tài Xỉu MD5 — Big Small MD5** (`/md5`, `/game/md5`): đặt cược **TÀI / XỈU** 3 xúc xắc (trả thưởng x2), kết quả sinh minh bạch từ `md5(serverSeed:clientSeed:kỳ)` — công bố cam kết `md5(serverSeed)` trước khi lắc và công bố `serverSeed` sau khi có kết quả để xác minh; giao diện đỏ–vàng kiểu sảnh Tài Xỉu MD5 với **5 bàn** (THẦN TÀI, CHU TƯỚC, THANH LONG, HUYỀN VŨ, KỲ LÂN) hiển thị dạng cầu bóng số + chuỗi thắng, khung tròn trang trí Thần Tài, quầy quay số giữa hiển thị đồng hồ đếm ngược / 3 xúc xắc vàng, cụm nút tròn vàng quanh khung, thanh đặt cược nội tuyến với chip **1K–50M** + **x2 / ĐẶT CƯỢC / HỦY**, thanh **CHUỖI MD5 / KẾT QUẢ** kèm Copy, hủy cược, **lịch sử kết quả & Copy mã xác minh MD5**, thống kê cầu, xác minh MD5, đơn cược, hoạt động, bảng xếp hạng/chat demo, dock điều hướng dưới và hỗ trợ mobile; game Bắn cá demo dùng 10.000 xu chơi thử khi chưa đăng nhập và tự đồng bộ coin với số dư tài khoản khi đã đăng nhập; hiệu ứng splash LuckyWin có cánh + thanh tiến trình, quầng sáng/vòng xoay vàng quanh quầy quay khi đếm ngược, vụ nổ sáng + xúc xắc kem–vàng hiện kết quả kèm tổng điểm, chuyển kỳ bằng flash ánh sáng, chu kỳ mặc định 45 giây nhận cược + 12 giây công bố.
- **Sảnh Bắn cá tương tác**: bấm phòng bắn cá (trong mega menu hoặc mục Bắn cá ở trang chủ) mở popup danh sách game của nhà cung cấp (**JILI FISH**, **TP BẮN CÁ**, **CQ9 FISH**, **BBIN**, **KA BẮN CÁ**, **FC FISH**, FUNTA FISH, JDB FISH) với **icon và tên game con thật** (JILI 12 game, TP 28 game, CQ9 4 game, BBIN 2 game, KA 50 game, FC 5 game); bấm game mở màn hình splash có nút chuyển game hai bên, nút **Tiếp tục** vào game bắn cá demo chơi ngay trên trình duyệt: ngắm bằng chuột/cảm ứng, giữ để bắn; hệ thống **màn chơi + thanh tiến độ**, **boss (T-Rex vàng…) có thanh máu**, 4 **mức bắn x1/x3/x5/x10**, **combo** nhân thưởng, **kỹ năng ⚡** (phím Space) quét sạch cá và gây sát thương boss, **bắn tự động**, âm thanh tổng hợp WebAudio, lưu **kỷ lục** theo từng game; riêng **Dinosaur Tycoon / Dinosaur Tycoon II** có chế độ **thung lũng khủng long** (nền rừng/núi đá procedural, khủng long nhiều màu, T-Rex vàng boss, **đồng đội tự bắn** góc phải, **xe chở tinh thể đa bội 2x–208x**, cùng bộ kỹ năng bên phải **Khóa** đóng băng 3 giây, **Búa** giáng vào boss/cá lớn, **Sấm sét** và **Tự động**); tùy chọn **Không hiển thị lần sau** lưu trong `localStorage`.
- **Bắn Cá Đại Dương standalone** (`/banca`, cũng vào từ nút **Chơi ngay** ở sảnh Bắn cá trang chủ): dựng độc lập từ bộ atlas/âm thanh gốc trong `casino-master/res/textures/fishing` (26 loại cá & boss, 6 phòng, 6 nền đại dương, atlas `atlas.json` gọn trong `public/assets/banca/`), không cần server cũ; sân chơi **full màn hình** theo tỷ lệ cửa sổ, HUD neo gọn trên/dưới, nút **Toàn màn hình** (phím F) ẩn thanh trình duyệt; chơi bằng chuột/cảm ứng (giữ để bắn), 4 mức bắn x1/x3/x5/x10, combo nhân thưởng, cá vàng may mắn, thanh máu boss, kỹ năng **Sấm sét** nạp năng lượng, bắn tự động, hiệu ứng nổ/đồng xu/âm thanh gốc; khách chơi thử 10.000 xu, đăng nhập tự đồng bộ coin demo với số dư LuckyWin qua `POST /api/fish/sync`.
- **Trung tâm tài khoản** (`/account`): thông tin cá nhân & bảo mật, Trung tâm VIP, chuyển quỹ giữa số dư chính và Hũ tích lũy, Hũ tích lũy có biểu đồ thu nhập, Quỹ tiền & số dư nhà cung cấp, Lịch sử thắng thua, Chi tiết giao dịch, Lịch sử cược có bộ lọc, Hôm thư, Trung tâm trợ giúp và Kết quả mở thưởng.
- **Tài khoản admin** có sẵn **9.999.999đ** (tiền ảo demo) và **trang quản trị** (`/admin`): xem người dùng, cộng/đặt lại số dư, xem phiên cược và giao dịch gần đây.
- Hệ thống **đăng nhập / đăng ký** (mật khẩu băm scrypt, session cookie HttpOnly), dữ liệu lưu cục bộ tại `data/db.json`.

> ⚠️ Đây là bản **demo giải trí**: toàn bộ tiền, kết quả và phần thưởng là dữ liệu mô phỏng, không sử dụng tiền thật.

## Bản demo trực tuyến (GitHub Pages)

Bản tĩnh của **toàn bộ trang chủ LuckyWin** được deploy tại **https://nqvh.github.io/** (repo `NQVH.github.io`), giữ nguyên giao diện trang chủ như khi chạy `http://localhost:3000/`:

- Người dùng vào là thấy **trang chủ LuckyWin** đầy đủ (hero, game nổi bật, sảnh Bắn cá, casino, footer, menu...) và bấm **Đăng nhập / Đăng ký** trên header để mở modal tài khoản như bản chạy server.
- Sau khi đăng nhập, chọn **BẮN CÁ** hoặc **XÓC ĐĨA** trên trang chủ để chơi; coin demo dùng chung giữa hai game và được cộng/trừ vào số dư tài khoản.
- Tài khoản demo mẫu: `admin / admin123` (9.999.999đ) hoặc `demo / demo123` (10.000.000đ); khách đăng ký mới nhận 100.000đ coin demo. Trên GitHub Pages (web tĩnh) tài khoản & số dư lưu trong localStorage của từng trình duyệt khách.

Build lại bản tĩnh bằng `npm run build:site` (nguồn `public/` + shim `pages/shared/lw-site-backend.js` → xuất ra `site-root/`, sau đó push lên repo `NQVH.github.io`). Bản chạy server Node đầy đủ vẫn dùng tài khoản lưu trong `data/db.json` như mô tả bên dưới.

## Chạy nhanh

Yêu cầu: Node.js >= 18.

```bash
node server.js
# hoặc
npm start
```

Mở trình duyệt tại **http://localhost:3000**

Đổi cổng (nếu 3000 đang bận):

```bash
PORT=8080 node server.js
```

## Tài khoản admin

| Tên đăng nhập | Mật khẩu | Số dư khởi tạo |
| --- | --- | --- |
| `admin` | `admin123` | `9.999.999đ` |
| `admin1` … `admin5` | `123456` | `9.999.999đ` (tài khoản demo) |

- Tài khoản admin được tạo tự động lần đầu chạy (khi `data/db.json` chưa tồn tại).
- Admin có thể tự điều chỉnh số dư của mình trong **Trang quản trị** (nút **Về 9.999.999**).
- Người chơi mới đăng ký nhận 100.000đ tiền demo.

## Luật chơi Tài Xỉu LuckyWin

Mỗi phiên dùng 3 xúc xắc (kết quả ngẫu nhiên do server quyết định):

| Cửa cược | Điều kiện thắng | Trả thưởng |
| --- | --- | --- |
| **TÀI** | Tổng 11 – 18 và không phải bộ ba | x2 |
| **XỈU** | Tổng 3 – 10 và không phải bộ ba | x2 |
| **BÃO** | 3 xúc xắc giống nhau | x30 |
| **Tổng 3 / 18** | Tổng đúng bằng 3 / 18 | x190 |
| **Tổng 4 / 17** | Tổng đúng bằng 4 / 17 | x64 |
| **Tổng 5 / 16** | Tổng đúng bằng 5 / 16 | x32 |
| **Tổng 6 / 15** | Tổng đúng bằng 6 / 15 | x19 |
| **Tổng 7 / 14** | Tổng đúng bằng 7 / 14 | x13 |
| **Tổng 8 / 13** | Tổng đúng bằng 8 / 13 | x9 |
| **Tổng 9 / 12** | Tổng đúng bằng 9 / 12 | x8 |
| **Tổng 10 / 11** | Tổng đúng bằng 10 / 11 | x7 |

- Khi ra **Bão**, cược Tài và Xỉu thua; cược Bão và cược tổng chính xác vẫn được trả theo bảng trên.
- Mỗi phiên: **15 giây** đặt cược, **5 giây** lắc và công bố kết quả. Có thể hủy toàn bộ cược trong thời gian nhận cược.
- Mức cược tối thiểu **1.000đ**, tối đa **10.000.000đ** mỗi lần.

## Cấu trúc thư mục

```
.
├── server.js              # HTTP server + API + vòng cược (không dependency)
├── package.json
├── data/db.json           # Dữ liệu runtime (tự tạo, xóa để reset)
├── public/
│   ├── index.html         # Trang chủ
│   ├── account.html       # Trung tâm tài khoản (/account)
│   ├── game.html          # Game LuckyWin Tài Xỉu 3D
│   ├── md5.html           # Tài Xỉu MD5 — Big Small MD5 (/md5)
│   ├── admin.html         # Trang quản trị
│   ├── favicon.svg
│   ├── assets/            # Hình ảnh (chủ dự án cung cấp từ Demo.html)
│   │   ├── games/         # Icon Game nổi bật
│   │   ├── draws/         # Icon Sắp mở thưởng
│   │   ├── casino/        # Dealer, props, logo Casino trực tuyến
│   │   ├── fish/          # Artwork & 8 icon phòng Bắn cá
│   │   │   └── games/     # Icon & game con của JILI, TP, CQ9, BBIN, KA, FC
│   │   ├── sports/        # Logo & cầu thủ mục Thể thao
│   │   ├── banners/       # Banner hero slider toàn chiều rộng (WebP)
│   │   └── ui/            # Badge Mini Games (nền, tiêu đề, vòng sáng)
│   ├── css/{base,home,md5,account,game,admin}.css
│   └── js/{common,home,fish,md5,account,game,admin}.js
├── test/api.test.js       # Test API (node:test)
└── README.md
```

## API chính

| Method | Đường dẫn | Mô tả |
| --- | --- | --- |
| POST | `/api/auth/register` | Đăng ký tài khoản mới |
| POST | `/api/auth/login` | Đăng nhập |
| POST | `/api/auth/logout` | Đăng xuất |
| GET | `/api/me` | Thông tin người dùng hiện tại |
| GET | `/api/game/state` | Trạng thái phiên, số dư, cược hiện tại, lịch sử, thống kê, 5 bàn MD5, mã MD5/commitment |
| POST | `/api/game/bet` | Đặt cược `{ type, amount, roundId }` |
| POST | `/api/game/cancel-bet` | Hủy toàn bộ cược trong phiên đang mở |
| POST | `/api/fish/sync` | Đồng bộ coin demo của game Bắn cá với số dư tài khoản `{ delta }` (cần đăng nhập) |
| GET | `/api/account/overview` | Dữ liệu trung tâm tài khoản: thông tin, VIP, cược, giao dịch, kết quả mở thưởng, hộp thư |
| POST | `/api/account/transfer` | Chuyển quỹ giữa số dư chính và Hũ tích lũy `{ direction: 'to_wallet'\|'to_main', amount }` |
| GET | `/api/admin/overview` | Tổng quan quản trị (chỉ admin) |
| POST | `/api/admin/users/:id/balance` | Cộng/đặt số dư `{ mode: 'add'\|'set', amount }` (chỉ admin) |

## Kiểm thử

```bash
npm test
```

Bộ test dùng `node:test`, chạy server trên cổng ngẫu nhiên với dữ liệu tạm và xúc xắc được điều khiển để kiểm tra: đăng nhập admin, đăng ký, validation cược, hủy cược, quyết toán thắng/thua/bão, phân quyền admin, ghi nhớ dữ liệu qua lần khởi động lại, phục vụ trang tĩnh và **tính minh bạch MD5** (xúc xắc sinh đúng từ `md5(serverSeed:clientSeed:kỳ)`, cam kết/serverSeed/5 bàn MD5).

## Ghi chú vận hành

- Muốn **reset toàn bộ dữ liệu** (về đúng admin 9.999.999đ, xóa lịch sử): dừng server rồi xóa file `data/db.json`, sau đó chạy lại.
- Dữ liệu được ghi xuống `data/db.json` sau mỗi thay đổi quan trọng (đặt cược, quyết toán, đổi số dư, đăng ký).
- Thiết kế và đồ họa (logo, xúc xắc SVG, thẻ game, QR) đều được tạo mới bằng HTML/CSS/SVG trong dự án, không sử dụng hình ảnh hay thương hiệu của bên thứ ba.
