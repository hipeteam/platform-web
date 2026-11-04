import { LocalizedQuote, DailyReflectionPrompt } from '../types/daylight.types';

export const QUOTES_DATA: LocalizedQuote[] = [
  {
    id: 'q1',
    category: 'wisdom',
    author: 'Marcus Aurelius',
    text: {
      vi: 'Hạnh phúc của cuộc đời bạn phụ thuộc vào chất lượng những suy nghĩ của bạn.',
      en: 'The happiness of your life depends upon the quality of your thoughts.',
    },
    source: 'Meditations',
  },
  {
    id: 'q2',
    category: 'life',
    author: 'Lao Tzu (Lão Tử)',
    text: {
      vi: 'Hành trình vạn dặm bắt đầu từ một bước chân đơn giản.',
      en: 'The journey of a thousand miles begins with a single step.',
    },
    source: 'Đạo Đức Kinh',
  },
  {
    id: 'q3',
    category: 'mindfulness',
    author: 'Thích Nhất Hạnh',
    text: {
      vi: 'Mỉm cười, thở sâu và đi chậm lại. Không có con đường nào dẫn đến bình an; bình an chính là con đường.',
      en: 'Smile, breathe and go slowly. There is no way to peace; peace is the way.',
    },
  },
  {
    id: 'q4',
    category: 'creativity',
    author: 'Albert Einstein',
    text: {
      vi: 'Sự sáng tạo là trí thông minh đang vui đùa.',
      en: 'Creativity is intelligence having fun.',
    },
  },
  {
    id: 'q5',
    category: 'success',
    author: 'Steve Jobs',
    text: {
      vi: 'Cách duy nhất để làm nên công việc tuyệt vời là yêu lấy việc bạn đang làm.',
      en: 'The only way to do great work is to love what you do.',
    },
  },
  {
    id: 'q6',
    category: 'wisdom',
    author: 'Seneca',
    text: {
      vi: 'Không phải vì vạn sự khó khăn mà ta không dám, chính vì ta không dám nên vạn sự mới trở nên khó khăn.',
      en: 'It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.',
    },
  },
  {
    id: 'q7',
    category: 'mindfulness',
    author: 'Rumi',
    text: {
      vi: 'Đừng than phiền về bóng tối. Hãy là người đầu tiên thắp lên ngọn đèn.',
      en: 'Do not grieve. Anything you lose comes round in another form.',
    },
  },
  {
    id: 'q8',
    category: 'life',
    author: 'Khổng Tử (Confucius)',
    text: {
      vi: 'Không quan trọng việc bạn đi chậm thế nào, miễn là bạn không dừng lại.',
      en: 'It does not matter how slowly you go as long as you do not stop.',
    },
  },
  {
    id: 'q9',
    category: 'creativity',
    author: 'Leonardo da Vinci',
    text: {
      vi: 'Sự giản đơn chính là đỉnh cao tối thượng của sự tinh xảo.',
      en: 'Simplicity is the ultimate sophistication.',
    },
  },
  {
    id: 'q10',
    category: 'success',
    author: 'Aristotle',
    text: {
      vi: 'Chúng ta chính là những gì chúng ta lặp đi lặp lại. Bởi vậy, sự xuất sắc không phải một hành vi, mà là một thói quen.',
      en: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    },
  },
];

export const DAILY_PROMPTS: DailyReflectionPrompt[] = [
  {
    id: 'p1',
    question: {
      vi: 'Điều gì trong ngày hôm nay mà bạn cảm thấy biết ơn sâu sắc nhất?',
      en: 'What is one thing today that you feel deeply grateful for?',
    },
  },
  {
    id: 'p2',
    question: {
      vi: 'Nếu chỉ được hoàn thành một mục tiêu duy nhất hôm nay để cảm thấy trọn vẹn, đó sẽ là gì?',
      en: 'If you could accomplish only one thing today to feel fulfilled, what would it be?',
    },
  },
  {
    id: 'p3',
    question: {
      vi: 'Bạn có thể mang lại sự tử tế hoặc niềm vui nào cho người xung quanh hôm nay?',
      en: 'What act of kindness or joy can you bring to someone around you today?',
    },
  },
  {
    id: 'p4',
    question: {
      vi: 'Khoảnh khắc nào mang lại cho bạn cảm giác tĩnh lặng và bình an nhất gần đây?',
      en: 'What recent moment brought you the greatest sense of calm and stillness?',
    },
  },
];
