import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  LocaleConfig,
  type CalendarProps,
} from 'react-native-calendars';
import { OptionSelectorSheet } from '@pumped/ui/forms/OptionSelectorSheet';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import { i18n } from '@/i18n';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { periodBounds, type HistoryPeriod } from './historyPeriod';

type HistoryCalendarProps = {
  workouts: WorkoutHistoryItem[];
  period: HistoryPeriod;
  onChange: (period: HistoryPeriod) => void;
};

function setLocale(language: string) {
  const months = Array.from({ length: 12 }, (_, i) => new Date(2024, i, 1));
  const days = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + i));
  LocaleConfig.locales[language] = {
    monthNames: months.map(date =>
      date.toLocaleDateString(language, { month: 'long' }),
    ),
    monthNamesShort: months.map(date =>
      date.toLocaleDateString(language, { month: 'short' }),
    ),
    dayNames: days.map(date =>
      date.toLocaleDateString(language, { weekday: 'long' }),
    ),
    dayNamesShort: days.map(date =>
      date.toLocaleDateString(language, { weekday: 'short' }),
    ),
  };
  LocaleConfig.defaultLocale = language;
}
setLocale(i18n.language);
i18n.on('languageChanged', setLocale);

function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

const theme: CalendarProps['theme'] = {
  calendarBackground: colors.card,
  dayTextColor: colors.ink,
  textDisabledColor: colors.muted2,
  textSectionTitleColor: colors.muted,
  textDayFontWeight: '500',
  textDayFontSize: 15,
  textDayHeaderFontWeight: '600',
  textDayHeaderFontSize: 12,
  todayTextColor: colors.accent,
  todayBackgroundColor: colors.accentSoft,
  selectedDayBackgroundColor: colors.accent,
  selectedDayTextColor: colors.cream,
  selectedDotColor: colors.cream,
  dotColor: colors.accent,
  weekVerticalMargin: 3,
};

function rangeLabel(anchor: Date, months: number, language: string) {
  const { start, end } = periodBounds({ anchor, months });
  if (months === 1)
    return anchor.toLocaleDateString(language, {
      month: 'long',
      year: 'numeric',
    });
  if (months === 12) return String(start.getFullYear());
  const last = new Date(end.getTime() - 1);
  return (
    start.toLocaleDateString(language, { month: 'short' }) +
    ' – ' +
    last.toLocaleDateString(language, { month: 'short', year: 'numeric' })
  );
}

export function HistoryCalendar({
  workouts,
  period,
  onChange,
}: HistoryCalendarProps) {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const [open, setOpen] = useState(false);
  const { anchor, months, day } = period;
  const marks: NonNullable<CalendarProps['markedDates']> = {};
  for (const workout of workouts)
    marks[dateKey(new Date(workout.startedAt))] = { marked: true };
  if (day) {
    const key = dateKey(new Date(anchor.getFullYear(), anchor.getMonth(), day));
    marks[key] = { ...marks[key], selected: true };
  }
  const options = (
    [
      [1, 'month'],
      [3, 'quarter'],
      [6, 'half'],
      [12, 'year'],
    ] as const
  ).map(([size, key]) => ({
    value: String(size),
    label:
      t(`history.calendar.${key}`) + ' · ' + rangeLabel(anchor, size, language),
  }));
  const today = new Date();
  const latest =
    anchor.getFullYear() === today.getFullYear() &&
    anchor.getMonth() === today.getMonth();
  return (
    <View className="rounded-[24px] bg-surface-card px-2 pb-3 pt-1">
      <Calendar
        key={language}
        current={dateKey(anchor)}
        theme={theme}
        firstDay={1}
        hideExtraDays
        enableSwipeMonths
        maxDate={dateKey(today)}
        disableArrowRight={latest}
        onPressArrowRight={next => {
          if (!latest) next();
        }}
        renderArrow={direction => (
          <ClayIcon
            name={direction === 'left' ? 'back' : 'chevron'}
            size={18}
            color={direction === 'right' && latest ? colors.line : colors.ink}
          />
        )}
        renderHeader={() => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t('history.calendar.range')}
            onPress={() => setOpen(true)}
            className="items-center py-2"
          >
            <View className="flex-row items-center gap-1">
              <Text className="t-heading">
                {rangeLabel(anchor, 1, language)}
              </Text>
              <ClayIcon name="chevronDown" size={16} color={colors.muted} />
            </View>
            {months > 1 ? (
              <Text className="text-[12px] font-semibold text-accent">
                {rangeLabel(anchor, months, language)}
              </Text>
            ) : null}
          </Pressable>
        )}
        markedDates={marks}
        onMonthChange={date =>
          onChange({ anchor: new Date(date.year, date.month - 1, 1), months })
        }
        onDayPress={date =>
          onChange({ ...period, day: date.day === day ? undefined : date.day })
        }
      />
      <OptionSelectorSheet
        title={t('history.calendar.range')}
        visible={open}
        onClose={() => setOpen(false)}
        options={options}
        value={String(months)}
        onChange={value => onChange({ anchor, months: Number(value) })}
      />
    </View>
  );
}
