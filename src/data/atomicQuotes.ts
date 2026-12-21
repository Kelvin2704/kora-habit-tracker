import { Language } from '../types/habit';

export interface AtomicHabitQuote {
  quoteVi: string;
  quoteEn: string;
  takeawayVi: string;
  takeawayEn: string;
}

export const ATOMIC_HABIT_QUOTES: AtomicHabitQuote[] = [
  {
    quoteVi: 'Thói quen là lãi kép của bản thân — tốt hơn 1% mỗi ngày.',
    quoteEn: 'Habits are compound interest — just 1% better daily.',
    takeawayVi: 'Bước nhỏ hôm nay, thay đổi lớn ngày mai.',
    takeawayEn: 'Small wins today compound into lasting change.',
  },
  {
    quoteVi: 'Mỗi hành động nhỏ là một phiếu bầu cho con người bạn muốn trở thành.',
    quoteEn: 'Every small action votes for the person you wish to become.',
    takeawayVi: 'Kỷ luật bắt đầu từ danh tính bạn chọn.',
    takeawayEn: 'Identity is built one rep at a time.',
  },
  {
    quoteVi: 'Đừng lo mục tiêu quá xa — hãy xây một hệ thống dễ làm mỗi ngày.',
    quoteEn: 'Fall in love with your daily system, not distant outcomes.',
    takeawayVi: 'Giữ nhịp đều đặn quan trọng hơn tốc độ.',
    takeawayEn: 'Steady execution beats distant wishes.',
  },
  {
    quoteVi: 'Quy tắc 2 phút: làm bước đầu dễ đến mức bạn không thể từ chối.',
    quoteEn: 'Two-Minute Rule: make starting effortless.',
    takeawayVi: 'Mệt vẫn làm 2 phút để không đứt mạch.',
    takeawayEn: 'Scale down on tired days, never break the chain.',
  },
  {
    quoteVi: 'Đừng bao giờ bỏ lỡ 2 ngày liên tiếp — lỡ 1 ngày chỉ là tai nạn.',
    quoteEn: 'Never miss twice — missing once is just an accident.',
    takeawayVi: 'Quay lại hôm nay quan trọng hơn sự hoàn hảo.',
    takeawayEn: 'Showing up beats perfection every time.',
  },
  {
    quoteVi: 'Người kỷ luật xuất hiện đều đặn cả những ngày không có hứng thú.',
    quoteEn: 'Stay consistent even when motivation fades.',
    takeawayVi: 'Kỷ luật nhẹ nhàng giữ bạn đi xa hơn cảm xúc.',
    takeawayEn: 'Gentle discipline outlasts bursts of willpower.',
  },
  {
    quoteVi: 'Thiết kế môi trường dễ thực hiện tốt hơn nhiều so với gồng ý chí.',
    quoteEn: 'Design your space so good choices are the easiest.',
    takeawayVi: 'Đặt tín hiệu nhắc ngay trước mắt bạn.',
    takeawayEn: 'Keep obvious cues right where you live.',
  },
  {
    quoteVi: 'Thành công đến từ việc nhỏ hằng ngày, không phải phép màu một đêm.',
    quoteEn: 'Success comes from small daily reps, not overnight leaps.',
    takeawayVi: 'Kiên nhẫn vượt qua vài tuần đầu tiên.',
    takeawayEn: 'Trust the silent build of daily effort.',
  },
  {
    quoteVi: 'Làm thói quen rõ ràng, dễ dàng, nhẹ nhàng và có phần thưởng.',
    quoteEn: 'Make habits obvious, easy, light, and rewarding.',
    takeawayVi: '4 bước đơn giản giúp việc tốt tự ở lại.',
    takeawayEn: 'Four calm laws for habits that naturally stick.',
  },
  {
    quoteVi: 'Neo thói quen mới ngay sau việc bạn chắc chắn làm mỗi sáng.',
    quoteEn: 'Stack a new habit right onto your morning routine.',
    takeawayVi: 'Pha cà phê → uống nước → hít thở 2 phút.',
    takeawayEn: 'After morning coffee → water → 2 calm minutes.',
  },
];

export function getDailyAtomicQuote(dateKey: string, lang: Language): {
  quote: string;
  takeaway: string;
} {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const item = ATOMIC_HABIT_QUOTES[hash % ATOMIC_HABIT_QUOTES.length];
  return {
    quote: lang === 'vi' ? item.quoteVi : item.quoteEn,
    takeaway: lang === 'vi' ? item.takeawayVi : item.takeawayEn,
  };
}
