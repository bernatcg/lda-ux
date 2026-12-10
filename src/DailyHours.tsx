import Typography from '@mui/material/Typography';
import type { Dayjs } from 'dayjs';
import {
  compareHours,
  DAILY_REFERENCE,
  getDailyShortfall,
  normalizeHours,
  subtractHours,
} from './data/timeEntries';

export default function DailyHours({ date, total }: { date: Dayjs; total: string }) {
  const remaining = getDailyShortfall(date, total);
  const belowReference = remaining !== '0';
  const isWeekday = date.day() !== 0 && date.day() !== 6;
  const aboveReference = isWeekday && compareHours(total, DAILY_REFERENCE) > 0;
  const enteredText = normalizeHours(total);
  const remainingText = normalizeHours(remaining);
  const surplusText = aboveReference ? normalizeHours(subtractHours(total, DAILY_REFERENCE)) : '';
  const description = `${enteredText} hours entered${
    belowReference ? `, ${remainingText} hours remaining` : ''
  }${aboveReference ? `, ${surplusText} hours over` : ''}`;

  return (
    <Typography
      variant="body2"
      aria-label={description}
      title={description}
      aria-live="polite"
      sx={(theme) => ({
        fontWeight: 600,
        fontVariantNumeric: 'tabular-nums',
        color: belowReference ? 'warning.dark' : 'text.primary',
        ...theme.applyStyles('dark', {
          color: belowReference ? 'warning.light' : 'text.primary',
        }),
      })}
    >
      {enteredText}h{belowReference ? ` (-${remainingText})` : ''}
      {aboveReference ? ` (+${surplusText})` : ''}
    </Typography>
  );
}
