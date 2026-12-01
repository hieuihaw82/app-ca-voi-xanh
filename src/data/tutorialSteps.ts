import { CameraPreset, SkillMode } from '../types';

export type TutorialHighlightTarget =
  | 'canvas'
  | 'hotspots'
  | 'underwater'
  | 'sliders'
  | 'rescue-throw'
  | 'challenge';

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  taskCue: string;
  voiceScript: string;
  highlight: TutorialHighlightTarget;
  setupMode?: SkillMode;
  setupCamera?: CameraPreset;
  ensureHotspots?: boolean;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'step-orbit',
    title: 'Xoay & ngắm bể bơi 3D',
    instruction:
      'Con hãy giữ chuột (hoặc dùng ngón tay) kéo nhẹ trên mặt bể bơi để xoay nhìn quanh bạn nhỏ và chú Cá Voi Xanh đang nổi nhé!',
    taskCue: 'Kéo xoay hoặc cuộn phóng to khung cảnh 3D',
    voiceScript:
      'Chào mừng con đến với bể bơi sinh tồn Cá Voi Xanh! Bước một: Con hãy dùng chuột hoặc ngón tay kéo nhẹ trên mặt bể bơi để xoay nhìn quanh bạn nhỏ và chú Cá Voi Xanh nhé!',
    highlight: 'canvas',
    setupMode: 'back-float',
    setupCamera: 'overview',
    ensureHotspots: true,
  },
  {
    id: 'step-hotspot',
    title: 'Mở nhãn hướng dẫn 3D',
    instruction:
      'Mỗi chiếc nhãn gắn trên người bơi đều giấu một bí kíp sinh tồn. Con hãy nhấn vào 1 nhãn 3D bất kỳ để nhận Sao An Toàn nhé!',
    taskCue: 'Nhấn vào 1 nhãn 3D trên nhân vật đang Nổi ngửa',
    voiceScript:
      'Giỏi lắm! Bước hai: Trên người bạn bơi có các chiếc nhãn viền vàng. Con hãy nhấn vào một nhãn bất kỳ để mở bí kíp Nổi ngửa và nhận Sao An Toàn nhé!',
    highlight: 'hotspots',
    setupMode: 'back-float',
    setupCamera: 'overview',
    ensureHotspots: true,
  },
  {
    id: 'step-underwater',
    title: 'Lặn xuống xem kỹ năng Đứng nước',
    instruction:
      'Để quan sát rõ hai tay quạt hình số 8 và chân đạp giữ nhịp dưới mặt nước, con hãy bấm nút "Dưới nước" hoặc bật "Xuyên nước" nhé!',
    taskCue: 'Nhấn nút "Dưới nước" hoặc "Xuyên nước" ở thanh điều khiển',
    voiceScript:
      'Bước ba: Chúng mình cùng học đứng nước ở vùng sâu hai mét! Con hãy bấm nút Dưới nước hoặc bật Xuyên nước ở thanh bên dưới để nhìn rõ hai tay quạt hình số tám nhé!',
    highlight: 'underwater',
    setupMode: 'tread-water',
    setupCamera: 'overview',
    ensureHotspots: true,
  },
  {
    id: 'step-sliders',
    title: 'Chỉnh tốc độ chậm & tạo gợn sóng',
    instruction:
      'Con muốn xem động tác thật chậm hay thử cảm giác bơi lúc có sóng lăn tăn? Hãy kéo nhẹ thanh "Tốc độ" hoặc "Gợn sóng" bên dưới!',
    taskCue: 'Kéo thanh trượt "Tốc độ" hoặc "Gợn sóng"',
    voiceScript:
      'Tuyệt vời! Bước bốn: Con hãy thử kéo thanh Tốc độ để xem động tác chậm lại, hoặc kéo thanh Gợn sóng để tạo sóng lăn tăn trên mặt bể nhé!',
    highlight: 'sliders',
  },
  {
    id: 'step-rescue',
    title: 'Thực hành Cứu hộ gián tiếp!',
    instruction:
      'Bạn nhỏ đang gặp nguy hiểm ở vùng sâu 2.0m! Nhớ quy tắc: không nhảy xuống nước — con hãy bấm nút cam "Ném phao cứu sinh!" từ trên bờ nhé!',
    taskCue: 'Nhấn nút "Ném phao cứu sinh!" để cứu bạn vào bờ',
    voiceScript:
      'Bước năm rất quan trọng: Bạn nhỏ đang cần giúp đỡ ở vùng nước sâu! Nhớ nhé, không tự nhảy xuống nước! Con hãy bấm nút cam Ném phao cứu sinh từ trên bờ để kéo bạn vào an toàn nào!',
    highlight: 'rescue-throw',
    setupMode: 'indirect-rescue',
    setupCamera: 'overview',
    ensureHotspots: true,
  },
  {
    id: 'step-challenge',
    title: 'Sẵn sàng chinh phục Thử thách nhanh!',
    instruction:
      'Con đã thành thạo toàn bộ bể bơi 3D Cá Voi Xanh rồi! Giờ con có thể thử tài phản xạ trong "Thử thách nhanh" hoặc tự do khám phá tiếp nhé.',
    taskCue: 'Chọn "Thử thách nhanh ngay!" hoặc "Hoàn thành"',
    voiceScript:
      'Hoan hô! Con đã hoàn thành xuất sắc tất cả các bước cùng Cá Voi Xanh rồi! Bây giờ con có thể bấm Thử thách ngay để thi phản xạ và săn huy hiệu thành tựu nhé!',
    highlight: 'challenge',
  },
];

