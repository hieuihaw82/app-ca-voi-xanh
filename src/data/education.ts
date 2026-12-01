import { CameraPreset, HotspotInfo, RescuePhase, SkillMode } from '../types';

export interface SkillModeMeta {
  id: SkillMode;
  shortLabel: string;
  fullTitle: string;
  zoneLabel: string;
  summary: string;
}

export const SKILL_MODES: SkillModeMeta[] = [
  {
    id: 'back-float',
    shortLabel: 'Nổi ngửa',
    fullTitle: 'Kỹ năng Nổi ngửa (Back Floating)',
    zoneLabel: 'Vùng nước nông – vừa · 0.65m – 1.2m',
    summary:
      'Nằm ngửa như chú sao biển, ngửa cằm nhìn lên trần nhà để thở thật đều và giữ sức!',
  },
  {
    id: 'tread-water',
    shortLabel: 'Đứng nước',
    fullTitle: 'Kỹ năng Đứng nước (Treading Water)',
    zoneLabel: 'Vùng nước sâu · 2.0m',
    summary:
      'Giữ đầu cao trên mặt nước sâu bằng tay quạt hình số 8 và chân đạp đều nhịp!',
  },
  {
    id: 'indirect-rescue',
    shortLabel: 'Cứu hộ gián tiếp',
    fullTitle: 'Cứu hộ gián tiếp (Indirect Rescue)',
    zoneLabel: 'Vùng nước sâu 2.0m · Đứng trên thành bể',
    summary:
      'Không tự nhảy xuống nước! Đứng vững trên bờ, gọi người lớn và ném phao gắn dây cứu bạn.',
  },
];

export const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'overview', label: 'Toàn cảnh' },
  { id: 'underwater', label: 'Dưới nước' },
  { id: 'closeup', label: 'Cận cảnh' },
];

export const RESCUE_PHASE_TEXT: Record<
  RescuePhase,
  { status: string; instruction: string }
> = {
  idle: {
    status: 'Bạn nhỏ đang cần giúp đỡ ở vùng sâu 2.0m!',
    instruction:
      'Canh kim vào vùng xanh lá trên thanh ngắm rồi bấm "Ném phao!" để phao rơi đúng tầm tay bạn nhé!',
  },
  throwing: {
    status: 'Đang ném phao cứu sinh bay qua mặt nước...',
    instruction:
      'Quan sát quỹ đạo bay của chiếc phao cứu sinh nhé!',
  },
  missed: {
    status: 'Ôi, ném lệch chỗ rồi! Đang kéo phao về để thử lại...',
    instruction:
      'Bình tĩnh nhé! Đợi phao kéo về rồi canh kim đúng vùng xanh lá ở giữa để ném lại nào!',
  },
  grabbing: {
    status: 'Bạn đã bám chặt vào phao cứu sinh!',
    instruction:
      'Ôm chặt chiếc phao vào ngực, ngửa mặt hít thở thật bình tĩnh nào.',
  },
  pulling: {
    status: 'Đang kéo dây đưa bạn vào thành bể...',
    instruction:
      'Đứng vững trên bờ, kéo dây chậm rãi và đều tay đưa bạn vào gần cầu thang.',
  },
  rescued: {
    status: 'Tuyệt vời! Bạn nhỏ đã vào bờ an toàn!',
    instruction:
      'Con đã thực hiện đúng quy tắc cứu hộ gián tiếp! Bấm "Thực hiện lại" để luyện thêm nhé.',
  },
};

export const HOTSPOTS: HotspotInfo[] = [
  // Mode 1: Back Floating
  {
    id: 'bf-head',
    icon: '🙂',
    mode: 'back-float',
    anchorKey: 'head',
    label: 'Ngửa đầu giữ đường thở',
    title: 'Ngửa cằm nhìn trần nhà, tai chạm nước',
    tip: 'Con hãy ngửa đầu nhẹ ra sau sao cho hai tai ngập trong nước, còn mũi và miệng luôn hướng lên trời. Nếu nhấc đầu lên nhìn chân thì người sẽ bị chìm đấy!',
    keyAction: 'Mẹo Cá Voi Xanh: Hít vào thật sâu, thở ra êm nhẹ và bình tĩnh.',
  },
  {
    id: 'bf-torso',
    icon: '⭐',
    mode: 'back-float',
    anchorKey: 'torso',
    label: 'Thả lỏng cơ thể',
    title: 'Thả lỏng mềm mại như chú sao biển',
    tip: 'Hai lá phổi đầy không khí giống như đôi phao nhỏ giúp con nổi bồng bềnh! Hãy ưỡn nhẹ ngực và bụng lên sát mặt nước, không gồng cứng cổ vai nhé.',
    keyAction: 'Mẹo Cá Voi Xanh: Càng thả lỏng người, con nổi càng lâu và không mệt!',
  },
  {
    id: 'bf-arms',
    icon: '🖐️',
    mode: 'back-float',
    anchorKey: 'rightHand',
    label: 'Quạt tay giữ thăng bằng',
    title: 'Dang rộng hai tay quạt nhẹ dưới nước',
    tip: 'Mở hai cánh tay rộng sang ngang như đôi cánh chim, để bàn tay chìm dưới mặt nước và quạt nhẹ qua lại để giữ thăng bằng thật vững.',
    keyAction: 'Mẹo Cá Voi Xanh: Giữ bàn tay dưới mặt nước — không giơ cao lên trời!',
  },
  {
    id: 'bf-feet',
    icon: '🦶',
    mode: 'back-float',
    anchorKey: 'feet',
    label: 'Đạp chân giữ nhịp',
    title: 'Thả lỏng bàn chân & vẫy nhẹ khi cần',
    tip: 'Hai chân duỗi mềm tự nhiên. Khi thấy mũi chân hơi chìm xuống, con chỉ cần vẫy nhẹ luân phiên để đẩy chân nổi trở lại nhé.',
    keyAction: 'Mẹo Cá Voi Xanh: Vẫy nhẹ nhàng thôi, không đạp mạnh làm bắn nước vào mặt.',
  },

  // Mode 2: Treading Water
  {
    id: 'tw-head',
    icon: '🙂',
    mode: 'tread-water',
    anchorKey: 'head',
    label: 'Giữ cằm trên mặt nước',
    title: 'Giữ đầu thẳng & thở đều thật bình tĩnh',
    tip: 'Giữ cằm ngay trên mặt nước và mắt nhìn thẳng về phía trước. Hít thở sâu từng nhịp chậm giúp cơ thể nổi nhẹ hơn và tiết kiệm sức.',
    keyAction: 'Mẹo Cá Voi Xanh: Không hoảng sợ vung tay lên trời kẻo bị chìm xuống!',
  },
  {
    id: 'tw-hands',
    icon: '♾️',
    mode: 'tread-water',
    anchorKey: 'rightHand',
    label: 'Quạt tay hình số 8',
    title: 'Vẽ hình số 8 dưới nước bằng hai bàn tay',
    tip: 'Khép nhẹ các ngón tay, đưa hai tay ngang ngực vẽ hình số 8 nằm ngang. Nghiêng lòng bàn tay ép nước xuống dưới để đẩy người nổi cao lên!',
    keyAction: 'Mẹo Cá Voi Xanh: Bật "Xuyên nước" để quan sát đường vẽ hình số 8 màu xanh!',
  },
  {
    id: 'tw-feet',
    icon: '🦵',
    mode: 'tread-water',
    anchorKey: 'feet',
    label: 'Đạp chân giữ nhịp',
    title: 'Đạp chân xoay tròn đều nhịp dưới nước',
    tip: 'Co gối mở sang hai bên rồi đạp xoay tròn lòng bàn chân luân phiên giống như đang đạp xe dưới nước giúp đầu con luôn nổi vững vàng.',
    keyAction: 'Mẹo Cá Voi Xanh: Giữ nhịp đạp đều đặn như đếm 1 – 2 – 1 – 2 nhé!',
  },

  // Mode 3: Indirect Rescue
  {
    id: 'ir-post',
    icon: '🧍',
    mode: 'indirect-rescue',
    anchorKey: 'rescuePost',
    label: 'Đứng vững trên bờ',
    title: 'Quy tắc số 1: Không nhảy xuống cứu trực tiếp!',
    tip: 'Trẻ em tuyệt đối không nhảy xuống nước kéo bạn vì bạn đang hoảng loạn sẽ bám chặt khiến cả hai gặp nguy hiểm. Hãy hô to gọi người lớn và đứng chắc trên bờ!',
    keyAction: 'Mẹo Cá Voi Xanh: Luôn dùng phao, sào dài hoặc dây để cứu từ trên bờ.',
  },
  {
    id: 'ir-buoy',
    icon: '🛟',
    mode: 'indirect-rescue',
    anchorKey: 'buoy',
    label: 'Ném & bám phao cứu sinh',
    title: 'Ném phao rơi ngay trước tầm tay bạn',
    tip: 'Ném chiếc phao có buộc dây rơi ngay phía trước mặt bạn đang gặp nạn để bạn vươn tay ôm chặt vào phao, lấy lại nhịp thở an toàn.',
    keyAction: 'Mẹo Cá Voi Xanh: Nhắc bạn ôm chắc phao vào ngực, không buông tay!',
  },
  {
    id: 'ir-swimmer',
    icon: '🪢',
    mode: 'indirect-rescue',
    anchorKey: 'torso',
    label: 'Kéo chậm vào thành bể',
    title: 'Thu dây đều tay đưa bạn về cầu thang',
    tip: 'Ngồi thấp hoặc đứng chân trước chân sau thật vững trên bờ, kéo dây từ từ để đưa bạn lướt nhẹ vào sát thành bể và vị trí cầu thang lên bờ.',
    keyAction: 'Mẹo Cá Voi Xanh: Giữ dây căng nhẹ và kéo đều cho đến khi bạn chạm thành bể.',
  },
];

/**
 * Câu hỏi Thử thách nhanh. Lời hỏi được đọc thành tiếng nên viết ngắn,
 * dễ nghe với trẻ lớp 1–2. Trẻ trả lời bằng cách chạm vào đúng bộ phận
 * (nhãn có hình) trên nhân vật 3D.
 *
 * NỘI DUNG AN TOÀN — CHỜ GIÁO VIÊN DUYỆT trước khi phát hành.
 */
export const CHALLENGE_QUESTIONS: import('../types').ChallengeQuestion[] = [
  {
    id: 'q-bf-head',
    mode: 'back-float',
    recommendedCamera: 'closeup',
    targetHotspotId: 'bf-head',
    prompt: 'Khi nổi ngửa, phải ngửa phần nào lên để mũi và miệng thở được?',
    hint: 'Nhìn lên cái đầu đang ngửa cằm nhé!',
  },
  {
    id: 'q-bf-torso',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-torso',
    prompt: 'Phần nào cần thả lỏng như chú sao biển để con nổi lâu?',
    hint: 'Chạm vào phần ngực và bụng!',
  },
  {
    id: 'q-bf-arms',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-arms',
    prompt: 'Khi bị nghiêng người, con dang rộng và quạt nhẹ phần nào?',
    hint: 'Tìm bàn tay đang mở sang ngang!',
  },
  {
    id: 'q-bf-feet',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-feet',
    prompt: 'Khi chân bị chìm xuống, con vẫy nhẹ phần nào?',
    hint: 'Nhìn xuống cuối người bơi nhé!',
  },
  {
    id: 'q-tw-head',
    mode: 'tread-water',
    recommendedCamera: 'closeup',
    targetHotspotId: 'tw-head',
    prompt: 'Khi đứng nước ở chỗ sâu, phải giữ phần nào luôn trên mặt nước?',
    hint: 'Phần giúp con thở được ở trên mặt nước!',
  },
  {
    id: 'q-tw-hands',
    mode: 'tread-water',
    recommendedCamera: 'underwater',
    targetHotspotId: 'tw-hands',
    prompt: 'Phần nào vẽ hình số tám dưới nước để nâng người lên?',
    hint: 'Nhìn hai bàn tay đang quạt dưới nước!',
  },
  {
    id: 'q-tw-feet',
    mode: 'tread-water',
    recommendedCamera: 'underwater',
    targetHotspotId: 'tw-feet',
    prompt: 'Phần nào đạp đều như đạp xe để con không bị chìm?',
    hint: 'Chạm vào đôi chân ở phía dưới!',
  },
  {
    id: 'q-ir-post',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-post',
    prompt: 'Thấy bạn bị đuối nước, con phải đứng ở đâu để giúp bạn?',
    hint: 'Không nhảy xuống nước! Tìm chỗ trên bờ.',
  },
  {
    id: 'q-ir-buoy',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-buoy',
    prompt: 'Con ném vật gì tới trước mặt bạn để bạn ôm chặt?',
    hint: 'Tìm chiếc phao màu cam có dây!',
  },
  {
    id: 'q-ir-swimmer',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-swimmer',
    prompt: 'Bạn đã ôm phao rồi. Tiếp theo con làm gì để đưa bạn vào bờ?',
    hint: 'Tìm sợi dây kéo trên người bạn!',
  },
];
