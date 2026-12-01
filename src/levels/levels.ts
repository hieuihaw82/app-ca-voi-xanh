import { SkillMode } from '../types';

/**
 * Khung "Hành trình Cá Voi Xanh": mỗi kiến thức bơi lội / an toàn nước là
 * một màn chơi, xếp theo các chặng giống lộ trình Little Whale của trung tâm.
 *
 * Giai đoạn 1 chỉ mở 3 màn trong bể bơi 3D. Các màn còn lại đã có chỗ trong
 * bản đồ (trạng thái `sap-ra-mat`) để Giai đoạn 2–3 lần lượt làm thành trò chơi.
 */

export type ChapterId = 'lam-quen-nuoc' | 'sinh-ton' | 'cuu-ban' | 'boi-ky-thuat';

export interface Chapter {
  id: ChapterId;
  order: number;
  title: string;
  icon: string;
}

export type LevelStatus = 'choi-duoc' | 'sap-ra-mat';

/** Nội dung an toàn phải được giáo viên trung tâm duyệt trước khi phát hành. */
export type ContentReview = 'cho-duyet' | 'da-duyet';

export interface LevelDef {
  id: string;
  chapter: ChapterId;
  order: number;
  title: string;
  icon: string;
  status: LevelStatus;
  review: ContentReview;
  /** Màn chơi diễn ra trong bể bơi 3D với kỹ năng này. */
  skillMode?: SkillMode;
  /** Lời Cá Voi Xanh giới thiệu khi trẻ chọn màn (đọc thành tiếng, < 15 giây). */
  intro: string;
  /** Ý tưởng trò chơi cho các màn chưa làm. */
  gameIdea?: string;
}

export const CHAPTERS: Chapter[] = [
  { id: 'lam-quen-nuoc', order: 1, title: 'Làm quen nước', icon: '💧' },
  { id: 'sinh-ton', order: 2, title: 'Sinh tồn', icon: '🛟' },
  { id: 'cuu-ban', order: 3, title: 'Cứu bạn an toàn', icon: '🤝' },
  { id: 'boi-ky-thuat', order: 4, title: 'Bơi kỹ thuật', icon: '🐸' },
];

export const LEVELS: LevelDef[] = [
  {
    id: 'tho-nuoc',
    chapter: 'lam-quen-nuoc',
    order: 1,
    title: 'Thổi bong bóng',
    icon: '🫧',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Úp mặt xuống nước thì thổi bong bóng, ngẩng lên thì hít vào thật sâu nhé!',
    gameIdea: 'Chạm theo nhịp: úp mặt thì thổi, ngẩng lên thì hít.',
  },
  {
    id: 'noi-quy-ho-boi',
    chapter: 'lam-quen-nuoc',
    order: 2,
    title: 'Nội quy hồ bơi',
    icon: '📋',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Hồ bơi có những bạn đang làm sai nội quy. Con tìm giúp Cá Voi Xanh nhé!',
    gameIdea: 'Tìm lỗi sai: bạn chạy trên bờ, xô đẩy, xuống nước khi không có người lớn.',
  },
  {
    id: 'ao-phao',
    chapter: 'lam-quen-nuoc',
    order: 3,
    title: 'Mặc áo phao',
    icon: '🦺',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Cùng mặc áo phao thật đúng cách: cài đủ khoá và kéo dây cho vừa người nhé!',
    gameIdea: 'Kéo thả để cài khoá theo đúng thứ tự, kiểm tra áo vừa người.',
  },
  {
    id: 'noi-ngua',
    chapter: 'sinh-ton',
    order: 1,
    title: 'Nổi ngửa',
    icon: '⭐',
    status: 'choi-duoc',
    review: 'cho-duyet',
    skillMode: 'back-float',
    intro:
      'Nằm ngửa như chú sao biển, ngửa cằm nhìn lên trời để thở thật đều và giữ sức nhé!',
  },
  {
    id: 'dung-nuoc',
    chapter: 'sinh-ton',
    order: 2,
    title: 'Đứng nước',
    icon: '♾️',
    status: 'choi-duoc',
    review: 'cho-duyet',
    skillMode: 'tread-water',
    intro:
      'Ở chỗ nước sâu, con giữ đầu cao bằng cách quạt tay hình số tám và đạp chân đều như đạp xe nhé!',
  },
  {
    id: 'cho-nao-duoc-boi',
    chapter: 'sinh-ton',
    order: 3,
    title: 'Chỗ nào được bơi?',
    icon: '🗺️',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Ao, sông, hồ hay bể bơi có người cứu hộ? Con chọn giúp nơi nào bơi an toàn nhé!',
    gameIdea: 'Chọn nơi an toàn để bơi giữa ao, sông, hồ có người lớn và hồ bơi có cứu hộ.',
  },
  {
    id: 'cuu-ho-gian-tiep',
    chapter: 'cuu-ban',
    order: 1,
    title: 'Ném phao cứu bạn',
    icon: '🛟',
    status: 'choi-duoc',
    review: 'cho-duyet',
    skillMode: 'indirect-rescue',
    intro:
      'Thấy bạn gặp nạn, không nhảy xuống nước! Con đứng vững trên bờ, gọi người lớn và ném phao có dây cho bạn nhé!',
  },
  {
    id: 'dong-chay-xa-bo',
    chapter: 'cuu-ban',
    order: 2,
    title: 'Dòng chảy xa bờ',
    icon: '🌊',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Nếu nước kéo con ra xa bờ, đừng bơi ngược lại. Bơi song song với bờ để thoát ra nhé!',
    gameIdea: 'Lái nhân vật bơi song song với bờ để thoát dòng chảy.',
  },
  {
    id: 'boi-ech',
    chapter: 'boi-ky-thuat',
    order: 1,
    title: 'Bơi ếch',
    icon: '🐸',
    status: 'sap-ra-mat',
    review: 'cho-duyet',
    intro: 'Co chân, đạp mạnh, rồi lướt thật dài. Co, đạp, lướt! Con thử bơi cùng chú ếch nhé!',
    gameIdea: 'Nhấn đúng nhịp co, đạp, lướt để ếch bơi nhanh.',
  },
];

export const PLAYABLE_LEVELS = LEVELS.filter((l) => l.status === 'choi-duoc');

export function getLevelForSkill(mode: SkillMode): LevelDef {
  const level = LEVELS.find((l) => l.skillMode === mode);
  if (!level) {
    throw new Error(`Chưa có màn chơi cho kỹ năng ${mode}`);
  }
  return level;
}

export function levelsInChapter(chapter: ChapterId): LevelDef[] {
  return LEVELS.filter((l) => l.chapter === chapter).sort(
    (a, b) => a.order - b.order
  );
}
