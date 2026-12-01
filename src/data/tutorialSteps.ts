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
      'Để thấy rõ hai tay quạt hình số 8 và chân đạp dưới nước, con hãy bấm nút "Nhìn dưới nước" có hình kính lặn nhé!',
    taskCue: 'Bấm nút 🤿 "Nhìn dưới nước"',
    voiceScript:
      'Bước ba: Chúng mình cùng học đứng nước ở chỗ sâu hai mét! Con hãy bấm nút Nhìn dưới nước, có hình chiếc kính lặn, để thấy rõ hai tay quạt hình số tám nhé!',
    highlight: 'underwater',
    setupMode: 'tread-water',
    setupCamera: 'overview',
    ensureHotspots: true,
  },
  {
    id: 'step-sliders',
    title: 'Xem thật chậm & thử có sóng',
    instruction:
      'Con muốn xem động tác thật chậm? Bấm nút chú Rùa 🐢. Muốn thử bơi khi có sóng? Bấm nút Sóng 🌊!',
    taskCue: 'Bấm nút 🐢 "Xem chậm" hoặc 🌊 "Có sóng"',
    voiceScript:
      'Tuyệt vời! Bước bốn: Con hãy bấm nút chú Rùa để xem động tác thật chậm, hoặc bấm nút Sóng để thử cảm giác bơi khi mặt nước có sóng nhé!',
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

