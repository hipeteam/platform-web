import type { Language } from '../types/daylight.types';

export type RemainingWorkStatus = 'before' | 'working' | 'after' | 'off';

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** Weekday in Vietnam, where the workday bar is defined. 0 is Sunday, 6 is Saturday. */
export function vietnamWeekday(date: Date): number {
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
  }).format(date);
  return WEEKDAY_INDEX[label] ?? date.getDay();
}

/** Saturday and Sunday are rest days. The workday bar does not run. */
export function isWeekendRest(weekday: number): boolean {
  return weekday === 0 || weekday === 6;
}

export function formatRemainClock(lang: Language, remainingSeconds: number): string {
  const clamped = Math.max(0, remainingSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  if (lang === 'vi') {
    if (hours > 0 && minutes > 0) return `${hours} giờ ${minutes} phút`;
    if (hours > 0) return `${hours} giờ`;
    return `${minutes} phút`;
  }
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

export type WorkdayLead = {
  title: string;
  icon: string;
  detail: string;
};

function offDayIcon(minutesPastMidnight: number): string {
  const hour = Math.floor(minutesPastMidnight / 60);
  if (hour >= 22 || hour < 5) return '🌙';
  if (hour < 11) return '☕';
  if (hour < 14) return '🍜';
  if (hour < 18) return '🌿';
  return '🌆';
}

/** Rest-day headline. Saturday stays off through Sunday; Sunday night points at Monday. */
function offDayDetail(lang: Language, minutesPastMidnight: number, weekday: number): string {
  const hour = Math.floor(minutesPastMidnight / 60);
  const saturday = weekday === 6;
  if (lang === 'vi') {
    if (hour >= 22 || hour < 5) {
      if (!saturday && hour >= 22) return 'Đêm an lành. Mai lại vào ca.';
      return saturday
        ? 'Đêm thứ bảy. Ngủ ngon, mai vẫn là ngày nghỉ.'
        : 'Đêm chủ nhật. Sáng nữa vẫn được nghỉ.';
    }
    if (hour < 11) {
      return saturday
        ? 'Sáng thứ bảy. Ngày nghỉ, cà phê chậm cũng được.'
        : 'Sáng chủ nhật. Ngày nghỉ cuối, thức dậy lúc nào cũng được.';
    }
    if (hour < 14) {
      return saturday
        ? 'Trưa thứ bảy. Ăn chậm, không có ca chiều.'
        : 'Trưa chủ nhật. Ăn chậm, chiều vẫn còn nghỉ.';
    }
    if (hour < 18) {
      return saturday
        ? 'Chiều thứ bảy. Đi chơi hay nằm nhà đều được.'
        : 'Chiều chủ nhật. Nghỉ nốt, mai mới vào ca.';
    }
    return saturday
      ? 'Tối thứ bảy. Ngày off còn dài tới hết chủ nhật.'
      : 'Tối chủ nhật. Sạc pin, mai lại đi làm.';
  }

  if (hour >= 22 || hour < 5) {
    if (!saturday && hour >= 22) return 'Rest up. Tomorrow’s shift is waiting.';
    return saturday
      ? 'Saturday night. Sleep in — tomorrow is still off.'
      : 'Sunday night. The morning is still a day off.';
  }
  if (hour < 11) {
    return saturday
      ? 'Saturday morning. Day off — slow coffee is allowed.'
      : 'Sunday morning. Last day off. Wake up whenever.';
  }
  if (hour < 14) {
    return saturday
      ? 'Saturday lunch. Eat slowly. No afternoon shift.'
      : 'Sunday lunch. Eat slowly. The afternoon is still yours.';
  }
  if (hour < 18) {
    return saturday
      ? 'Saturday afternoon. Go out, or stay on the couch.'
      : 'Sunday afternoon. Rest while you can. Monday is the next shift.';
  }
  return saturday
    ? 'Saturday evening. The day off lasts through Sunday.'
    : 'Sunday evening. Recharge. Work starts again tomorrow.';
}

/** Greeting and the workday line as one headline. The detail follows the shift milestone. */
export function workdayLead(
  lang: Language,
  minutesPastMidnight: number,
  status: RemainingWorkStatus,
  remainingSeconds: number,
  weekday = 1,
): WorkdayLead {
  const hour = Math.floor(minutesPastMidnight / 60);
  const minute = minutesPastMidnight % 60;
  const clock = formatRemainClock(lang, remainingSeconds);
  const title = hour >= 22 || hour < 5
    ? (lang === 'vi' ? 'Chúc bạn đêm an lành' : 'Good Night')
    : hour < 11
      ? (lang === 'vi' ? 'Chào buổi sáng' : 'Good Morning')
      : hour < 13
        ? (lang === 'vi' ? 'Chào buổi trưa' : 'Good Midday')
        : hour < 18
          ? (lang === 'vi' ? 'Chào buổi chiều' : 'Good Afternoon')
          : (lang === 'vi' ? 'Chào buổi tối' : 'Good Evening');
  const icon = status === 'off'
    ? offDayIcon(minutesPastMidnight)
    : hour >= 22 || hour < 5
      ? '🌙'
      : hour < 11
        ? '🌅'
        : hour < 12 || (hour === 12 && minute < 30)
          ? '🍱'
          : hour < 13
            ? '😴'
            : hour < 18
              ? '🌤️'
              : '🌆';

  let detail: string;
  if (status === 'off') {
    detail = offDayDetail(lang, minutesPastMidnight, weekday);
  } else if (hour >= 22 || hour < 5) {
    detail = lang === 'vi' ? 'Đêm an lành. Mai lại vào ca.' : 'Rest up. Tomorrow’s shift is waiting.';
  } else if (status === 'after') {
    detail = lang === 'vi' ? 'Tan làm rồi. Máy tắt, người về!' : 'Workday done. Laptop closed, human freed!';
  } else if (minutesPastMidnight < 8 * 60) {
    detail = lang === 'vi'
      ? `Còn ${clock} vào ca — cà phê đang khởi động.`
      : `${clock} until clock-in — coffee is warming up.`;
  } else if (minutesPastMidnight < 9 * 60) {
    detail = lang === 'vi'
      ? `Còn ${clock} vào ca — khởi động, chuẩn bị đi làm.`
      : `${clock} until clock-in — getting ready to head in.`;
  } else if (minutesPastMidnight < 11 * 60 + 45) {
    detail = lang === 'vi'
      ? `Còn ${clock} nữa tan làm. Sáng còn dài, giữ nhịp.`
      : `${clock} until 18:00. Morning is still long — keep the pace.`;
  } else if (minutesPastMidnight < 12 * 60) {
    detail = lang === 'vi'
      ? `Chuẩn bị ăn trưa. Còn ${clock} nữa tan làm.`
      : `Getting ready for lunch. ${clock} until 18:00.`;
  } else if (minutesPastMidnight < 12 * 60 + 30) {
    detail = lang === 'vi'
      ? `Đang ăn trưa. Còn ${clock} nữa tan làm.`
      : `Lunch is on. ${clock} until 18:00.`;
  } else if (minutesPastMidnight < 13 * 60) {
    detail = lang === 'vi'
      ? `Chợp mắt nạp pin. Còn ${clock} nữa tan làm.`
      : `Power nap. ${clock} until 18:00.`;
  } else {
    detail = remainingWorkLine(lang, status, remainingSeconds);
  }

  return { title, icon, detail };
}

/** Compact, playful remaining-time copy for the workday bar. Time stays in the line. */
export function remainingWorkLine(
  lang: Language,
  status: RemainingWorkStatus,
  remainingSeconds: number,
): string {
  const clock = formatRemainClock(lang, remainingSeconds);
  const remainingMinutes = Math.floor(Math.max(0, remainingSeconds) / 60);

  if (status === 'off') {
    return lang === 'vi'
      ? 'Ngày off. Hôm nay không có ca.'
      : 'Day off. No shift today.';
  }
  if (status === 'after') {
    return lang === 'vi' ? 'Tan làm rồi. Máy tắt, người về!' : 'Workday done. Laptop closed, human freed!';
  }
  if (status === 'before') {
    return lang === 'vi'
      ? `Còn ${clock} vào ca — cà phê đang khởi động.`
      : `${clock} until clock-in — coffee is warming up.`;
  }
  if (remainingMinutes >= 120) {
    return lang === 'vi'
      ? `Còn ${clock} nữa tan làm. Giữ nhịp, chiều còn dài.`
      : `${clock} until 18:00. Keep the pace — afternoon is still long.`;
  }
  if (remainingMinutes >= 60) {
    return lang === 'vi'
      ? `Còn ${clock} nữa tan làm. Não xếp balo rồi.`
      : `${clock} until 18:00. Brain is packing the bag.`;
  }
  if (remainingMinutes >= 20) {
    return lang === 'vi'
      ? `Còn ${clock} là tự do. Đừng ai giao task!`
      : `${clock} to freedom. Please, no new tasks!`;
  }
  return lang === 'vi'
    ? `Còn ${clock} — skill tốc biến sắp nổ.`
    : `${clock} left — teleport home is charging.`;
}

/** Commute copy follows the clock. After 18:20 it states the 18:00 forecast instead of telling you to leave. */
export function commuteOutlookLine(
  lang: Language,
  minutesPastMidnight: number,
  temperature: number,
  rainPct: number,
  rainy: boolean,
  offDay = false,
): string {
  const hot = temperature >= 34;
  if (offDay) {
    const when = minutesPastMidnight < 11 * 60
      ? (lang === 'vi' ? 'Nếu ra ngoài sáng nay' : 'If you head out this morning')
      : minutesPastMidnight < 17 * 60
        ? (lang === 'vi' ? 'Nếu ra ngoài chiều nay' : 'If you head out this afternoon')
        : (lang === 'vi' ? 'Nếu ra ngoài tối nay' : 'If you head out tonight');
    if (lang === 'vi') {
      if (rainy) return `${when}: ${temperature}°, khả năng mưa ${rainPct}%. Mang theo áo mưa hoặc ô.`;
      if (hot) return `${when}: ${temperature}°. Trời còn oi, nên chống nắng và uống nước.`;
      return `${when}: ${temperature}°, trời khô dễ chịu.`;
    }
    if (rainy) return `${when}: ${temperature}°, ${rainPct}% chance of rain. Take a raincoat or umbrella.`;
    if (hot) return `${when}: ${temperature}°. It still feels hot — shade and water help.`;
    return `${when}: ${temperature}°, dry and easy outside.`;
  }
  const phase = minutesPastMidnight >= 18 * 60 + 20
    ? 'passed'
    : minutesPastMidnight >= 16 * 60
      ? 'soon'
      : 'ahead';

  if (lang === 'vi') {
    if (phase === 'passed') {
      return `Dự báo lúc tan làm 18h: ${temperature}°, mưa ${rainPct}%.`;
    }
    const when = phase === 'soon' ? 'Sắp tan làm' : 'Tan làm lúc 18h';
    if (rainy) return `${when}: ${temperature}°, khả năng mưa ${rainPct}%. Nên mang theo áo mưa hoặc ô.`;
    if (hot) return `${when}: ${temperature}°. Đường về còn oi, nên chống nắng và uống nước.`;
    return `${when}: ${temperature}°, trời khô dễ chịu trên đường về.`;
  }

  if (phase === 'passed') {
    return `The 18:00 commute forecast was ${temperature}°, ${rainPct}% chance of rain.`;
  }
  const when = phase === 'soon' ? 'Leaving soon' : 'Heading home at 18:00';
  if (rainy) return `${when}: ${temperature}°, ${rainPct}% chance of rain. An umbrella or raincoat will help.`;
  if (hot) return `${when}: ${temperature}°. It will still feel hot — shade and water help.`;
  return `${when}: ${temperature}°, a dry and easy commute.`;
}
