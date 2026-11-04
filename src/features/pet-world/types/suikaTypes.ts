export interface PetTier {
  level: number;
  nameVi: string;
  nameEn: string;
  emoji: string;
  radius: number;
  color: string;
  textColor: string;
  score: number;
  glow: string;
}

export const PET_TIERS: PetTier[] = [
  { level: 1, nameVi: 'Trứng Cầu Vồng', nameEn: 'Rainbow Egg', emoji: '🥚', radius: 18, color: '#fef08a', textColor: '#854d0e', score: 2, glow: 'rgba(254, 240, 138, 0.6)' },
  { level: 2, nameVi: 'Gà Con Nhỏ', nameEn: 'Chirpy Chick', emoji: '🐥', radius: 24, color: '#fde047', textColor: '#713f12', score: 4, glow: 'rgba(253, 224, 71, 0.6)' },
  { level: 3, nameVi: 'Hamster Béo', nameEn: 'Chonky Hamster', emoji: '🐹', radius: 31, color: '#fed7aa', textColor: '#9a3412', score: 8, glow: 'rgba(254, 215, 170, 0.6)' },
  { level: 4, nameVi: 'Thỏ Trắng Ngọc', nameEn: 'Moon Bunny', emoji: '🐰', radius: 39, color: '#fbcfe8', textColor: '#9d174d', score: 16, glow: 'rgba(251, 207, 232, 0.6)' },
  { level: 5, nameVi: 'Mèo Vàng Hạnh Phúc', nameEn: 'Lucky Orange Cat', emoji: '🐱', radius: 48, color: '#fdba74', textColor: '#9a3412', score: 32, glow: 'rgba(253, 186, 116, 0.6)' },
  { level: 6, nameVi: 'Cún Corgi Vui Vẻ', nameEn: 'Happy Corgi', emoji: '🐶', radius: 58, color: '#fb923c', textColor: '#7c2d12', score: 64, glow: 'rgba(251, 146, 60, 0.6)' },
  { level: 7, nameVi: 'Capybara Chill', nameEn: 'Zen Capybara', emoji: '🦫', radius: 69, color: '#d6d3d1', textColor: '#292524', score: 128, glow: 'rgba(214, 211, 209, 0.6)' },
  { level: 8, nameVi: 'Gấu Trúc Tinh Anh', nameEn: 'Master Panda', emoji: '🐼', radius: 81, color: '#e2e8f0', textColor: '#0f172a', score: 256, glow: 'rgba(226, 232, 240, 0.6)' },
  { level: 9, nameVi: 'Kỳ Lân Cầu Vồng', nameEn: 'Dreamy Unicorn', emoji: '🦄', radius: 94, color: '#e9d5ff', textColor: '#6b21a8', score: 512, glow: 'rgba(233, 213, 255, 0.6)' },
  { level: 10, nameVi: 'Rồng Vàng Vũ Trụ', nameEn: 'Cosmic Gold Dragon', emoji: '🐉', radius: 108, color: '#fde68a', textColor: '#78350f', score: 1024, glow: 'rgba(253, 230, 138, 0.8)' },
];
