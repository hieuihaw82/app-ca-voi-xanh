import { AchievementBadgeDef, ProfileAvatarId } from '../types';

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  {
    id: 'junior-rescuer',
    title: 'Người cứu hộ nhí',
    description:
      'Ném phao cứu sinh từ trên bờ và kéo bạn nhỏ vào thành bể an toàn.',
    category: 'Cứu hộ',
    iconKey: 'lifebuoy',
    accentBg: 'bg-orange-500',
    accentBorder: 'border-orange-600',
    accentText: 'text-orange-700',
  },
  {
    id: 'back-float-master',
    title: 'Bậc thầy nổi ngửa',
    description:
      'Khám phá đầy đủ cả 4 điểm kỹ thuật an toàn trong bài học Nổi ngửa.',
    category: 'Kỹ năng',
    iconKey: 'waves',
    accentBg: 'bg-sky-500',
    accentBorder: 'border-sky-600',
    accentText: 'text-sky-700',
  },
  {
    id: 'lightning-reflex',
    title: 'Phản xạ chớp nhoáng',
    description:
      'Đạt thời gian phản xạ trung bình từ 2.5 giây trở xuống trong Thử thách nhanh.',
    category: 'Phản xạ',
    iconKey: 'zap',
    accentBg: 'bg-amber-400',
    accentBorder: 'border-amber-500',
    accentText: 'text-amber-800',
  },
  {
    id: 'tread-water-pro',
    title: 'Cao thủ đứng nước',
    description:
      'Khám phá trọn vẹn 3 điểm kỹ thuật Đứng nước ở vùng nước sâu 2.0m.',
    category: 'Kỹ năng',
    iconKey: 'shield',
    accentBg: 'bg-teal-500',
    accentBorder: 'border-teal-600',
    accentText: 'text-teal-700',
  },
  {
    id: 'perfect-quiz',
    title: 'Trí tuệ sinh tồn',
    description:
      'Trả lời chính xác 100% toàn bộ câu hỏi trong một lượt Thử thách nhanh.',
    category: 'Phản xạ',
    iconKey: 'sparkles',
    accentBg: 'bg-emerald-500',
    accentBorder: 'border-emerald-600',
    accentText: 'text-emerald-700',
  },
  {
    id: 'underwater-explorer',
    title: 'Thám hiểm dưới nước',
    description:
      'Quan sát chuyển động tay chân dưới mặt nước bằng góc nhìn Dưới nước hoặc Xuyên nước.',
    category: 'Khám phá',
    iconKey: 'eye',
    accentBg: 'bg-cyan-500',
    accentBorder: 'border-cyan-600',
    accentText: 'text-cyan-700',
  },
  {
    id: 'guide-graduate',
    title: 'Học viên gương mẫu',
    description:
      'Hoàn thành đầy đủ các bước thực hành trong Hướng dẫn tương tác.',
    category: 'Khám phá',
    iconKey: 'compass',
    accentBg: 'bg-indigo-500',
    accentBorder: 'border-indigo-600',
    accentText: 'text-indigo-700',
  },
  {
    id: 'safety-hero',
    title: 'Siêu sao Cá Voi Xanh',
    description:
      'Thu thập đủ tất cả 11/11 Sao An Toàn của toàn bộ bể bơi sinh tồn.',
    category: 'Kỹ năng',
    iconKey: 'crown',
    accentBg: 'bg-yellow-400',
    accentBorder: 'border-amber-500',
    accentText: 'text-amber-800',
  },
];

export const PROFILE_AVATARS: {
  id: ProfileAvatarId;
  label: string;
  bg: string;
  border: string;
}[] = [
  {
    id: 'whale',
    label: 'Cá Voi Xanh',
    bg: 'bg-[#0284c7]',
    border: 'border-[#0369a1]',
  },
  {
    id: 'dolphin',
    label: 'Cá Heo Nhanh',
    bg: 'bg-cyan-500',
    border: 'border-cyan-700',
  },
  {
    id: 'turtle',
    label: 'Rùa Biển',
    bg: 'bg-emerald-500',
    border: 'border-emerald-700',
  },
  {
    id: 'starfish',
    label: 'Sao Biển Vàng',
    bg: 'bg-amber-400',
    border: 'border-amber-600',
  },
];

export function getKidRankTitle(unlockedCount: number): string {
  if (unlockedCount >= 7) return 'Đại Sứ An Toàn Cá Voi Xanh';
  if (unlockedCount >= 5) return 'Hiệp Sĩ Bể Bơi Sinh Tồn';
  if (unlockedCount >= 3) return 'Đội Viên An Toàn Nước';
  if (unlockedCount >= 1) return 'Chiến Binh Bơi Lội Nhí';
  return 'Tập Sự Bơi Sinh Tồn';
}
