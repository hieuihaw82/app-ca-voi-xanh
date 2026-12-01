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
    mode: 'back-float',
    anchorKey: 'head',
    label: 'Ngửa đầu giữ đường thở',
    title: 'Ngửa cằm nhìn trần nhà, tai chạm nước',
    tip: 'Con hãy ngửa đầu nhẹ ra sau sao cho hai tai ngập trong nước, còn mũi và miệng luôn hướng lên trời. Nếu nhấc đầu lên nhìn chân thì người sẽ bị chìm đấy!',
    keyAction: 'Mẹo Cá Voi Xanh: Hít vào thật sâu, thở ra êm nhẹ và bình tĩnh.',
  },
  {
    id: 'bf-torso',
    mode: 'back-float',
    anchorKey: 'torso',
    label: 'Thả lỏng cơ thể',
    title: 'Thả lỏng mềm mại như chú sao biển',
    tip: 'Hai lá phổi đầy không khí giống như đôi phao nhỏ giúp con nổi bồng bềnh! Hãy ưỡn nhẹ ngực và bụng lên sát mặt nước, không gồng cứng cổ vai nhé.',
    keyAction: 'Mẹo Cá Voi Xanh: Càng thả lỏng người, con nổi càng lâu và không mệt!',
  },
  {
    id: 'bf-arms',
    mode: 'back-float',
    anchorKey: 'rightHand',
    label: 'Quạt tay giữ thăng bằng',
    title: 'Dang rộng hai tay quạt nhẹ dưới nước',
    tip: 'Mở hai cánh tay rộng sang ngang như đôi cánh chim, để bàn tay chìm dưới mặt nước và quạt nhẹ qua lại để giữ thăng bằng thật vững.',
    keyAction: 'Mẹo Cá Voi Xanh: Giữ bàn tay dưới mặt nước — không giơ cao lên trời!',
  },
  {
    id: 'bf-feet',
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
    mode: 'tread-water',
    anchorKey: 'head',
    label: 'Giữ cằm trên mặt nước',
    title: 'Giữ đầu thẳng & thở đều thật bình tĩnh',
    tip: 'Giữ cằm ngay trên mặt nước và mắt nhìn thẳng về phía trước. Hít thở sâu từng nhịp chậm giúp cơ thể nổi nhẹ hơn và tiết kiệm sức.',
    keyAction: 'Mẹo Cá Voi Xanh: Không hoảng sợ vung tay lên trời kẻo bị chìm xuống!',
  },
  {
    id: 'tw-hands',
    mode: 'tread-water',
    anchorKey: 'rightHand',
    label: 'Quạt tay hình số 8',
    title: 'Vẽ hình số 8 dưới nước bằng hai bàn tay',
    tip: 'Khép nhẹ các ngón tay, đưa hai tay ngang ngực vẽ hình số 8 nằm ngang. Nghiêng lòng bàn tay ép nước xuống dưới để đẩy người nổi cao lên!',
    keyAction: 'Mẹo Cá Voi Xanh: Bật "Xuyên nước" để quan sát đường vẽ hình số 8 màu xanh!',
  },
  {
    id: 'tw-feet',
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
    mode: 'indirect-rescue',
    anchorKey: 'rescuePost',
    label: 'Đứng vững trên bờ',
    title: 'Quy tắc số 1: Không nhảy xuống cứu trực tiếp!',
    tip: 'Trẻ em tuyệt đối không nhảy xuống nước kéo bạn vì bạn đang hoảng loạn sẽ bám chặt khiến cả hai gặp nguy hiểm. Hãy hô to gọi người lớn và đứng chắc trên bờ!',
    keyAction: 'Mẹo Cá Voi Xanh: Luôn dùng phao, sào dài hoặc dây để cứu từ trên bờ.',
  },
  {
    id: 'ir-buoy',
    mode: 'indirect-rescue',
    anchorKey: 'buoy',
    label: 'Ném & bám phao cứu sinh',
    title: 'Ném phao rơi ngay trước tầm tay bạn',
    tip: 'Ném chiếc phao có buộc dây rơi ngay phía trước mặt bạn đang gặp nạn để bạn vươn tay ôm chặt vào phao, lấy lại nhịp thở an toàn.',
    keyAction: 'Mẹo Cá Voi Xanh: Nhắc bạn ôm chắc phao vào ngực, không buông tay!',
  },
  {
    id: 'ir-swimmer',
    mode: 'indirect-rescue',
    anchorKey: 'torso',
    label: 'Kéo chậm vào thành bể',
    title: 'Thu dây đều tay đưa bạn về cầu thang',
    tip: 'Ngồi thấp hoặc đứng chân trước chân sau thật vững trên bờ, kéo dây từ từ để đưa bạn lướt nhẹ vào sát thành bể và vị trí cầu thang lên bờ.',
    keyAction: 'Mẹo Cá Voi Xanh: Giữ dây căng nhẹ và kéo đều cho đến khi bạn chạm thành bể.',
  },
];

export const CHALLENGE_QUESTIONS: import('../types').ChallengeQuestion[] = [
  {
    id: 'q-bf-head',
    mode: 'back-float',
    recommendedCamera: 'closeup',
    targetHotspotId: 'bf-head',
    prompt: 'Khi Nổi ngửa, cần chạm vào điểm nào giúp mũi và miệng luôn nổi trên sóng để thở?',
    hint: 'Nhìn lên phần đầu đang ngửa cằm lên trời nhé!',
  },
  {
    id: 'q-bf-torso',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-torso',
    prompt: 'Điểm nào giữ phổi đầy khí như đôi phao tự nhiên giúp con nổi mềm như sao biển?',
    hint: 'Chạm vào phần thân ngực và bụng đang thả lỏng!',
  },
  {
    id: 'q-bf-arms',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-arms',
    prompt: 'Khi nằm ngửa bị nghiêng người, con dùng điểm nào dang rộng quạt nhẹ giữ thăng bằng?',
    hint: 'Tìm nhãn gắn trên bàn tay đang mở sang ngang!',
  },
  {
    id: 'q-bf-feet',
    mode: 'back-float',
    recommendedCamera: 'overview',
    targetHotspotId: 'bf-feet',
    prompt: 'Nếu phần chân hơi chìm sâu khi Nổi ngửa, con cần vẫy nhẹ điểm nào?',
    hint: 'Quan sát phần bàn chân ở cuối thân người nhé!',
  },
  {
    id: 'q-tw-head',
    mode: 'tread-water',
    recommendedCamera: 'closeup',
    targetHotspotId: 'tw-head',
    prompt: 'Khi Đứng nước ở vùng sâu 2.0m, cần giữ điểm nào luôn cao trên mặt nước?',
    hint: 'Tìm điểm bảo vệ đường thở ở trên mặt nước!',
  },
  {
    id: 'q-tw-hands',
    mode: 'tread-water',
    recommendedCamera: 'underwater',
    targetHotspotId: 'tw-hands',
    prompt: 'Động tác tay nào vẽ đường cong dưới nước tạo lực nâng người khi Đứng nước?',
    hint: 'Nhìn vào hai bàn tay đang quạt ngang hình số 8 dưới nước!',
  },
  {
    id: 'q-tw-feet',
    mode: 'tread-water',
    recommendedCamera: 'underwater',
    targetHotspotId: 'tw-feet',
    prompt: 'Ở vùng nước sâu 2.0m, điểm nào đạp xoay tròn liên tục giúp con không bị chìm?',
    hint: 'Chạm vào phần chân đang đạp giữ nhịp phía dưới!',
  },
  {
    id: 'q-ir-post',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-post',
    prompt: 'Thấy bạn gặp nạn ở vùng nước sâu, nguyên tắc số 1 là đứng ở đâu để cứu hộ?',
    hint: 'Tuyệt đối không nhảy xuống nước — tìm điểm trên thành bể!',
  },
  {
    id: 'q-ir-buoy',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-buoy',
    prompt: 'Vật dụng nào cần ném rơi ngay trước tầm tay để bạn đang hoảng loạn ôm chặt?',
    hint: 'Tìm chiếc phao cứu sinh màu cam có buộc dây!',
  },
  {
    id: 'q-ir-swimmer',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-swimmer',
    prompt: 'Khi bạn đã bám phao, thao tác tiếp theo giúp đưa bạn an toàn về cầu thang là gì?',
    hint: 'Tìm điểm gắn trên người bạn đang chờ được kéo vào thành bể!',
  },
];

