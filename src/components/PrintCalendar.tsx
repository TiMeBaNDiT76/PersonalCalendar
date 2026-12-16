import { Fragment, type CSSProperties } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { MONTHS, WEEKDAYS } from '../i18n/dict';
import type { CalendarData } from '../types';
import { daysInMonth, fmtISO, pad, todayISO } from '../utils/dates';
import { typeLabel } from '../utils/labels';
import { assignLanes, monthEntries } from '../utils/lanes';

interface Props {
  data: CalendarData;
  /** Exportiertes Jahr (das aktiv angezeigte) */
  year: number;
}

/**
 * Druck-/PDF-Export (nur @media print sichtbar): zwei Seiten à 6 Monate
 * auf DIN A4 quer. Read-only – dieselbe Darstellung wie der Live-Kalender
 * (Bahnen für überlappende Termine, Typfarben, Terminnamen in Typfarbe),
 * aber ohne Interaktion. Bewusst getrennt vom interaktiven MonthGrid,
 * damit Carousel/Popover/DnD unberührt bleiben.
 */
export default function PrintCalendar({ data, year }: Props) {
  const { lang, t } = useI18n();

  const colorOf = (typeId: string): string =>
    data.types.find((ty) => ty.id === typeId)?.color ?? '#95a5a6';
  const typeName = (typeId: string): string => {
    const ty = data.types.find((x) => x.id === typeId);
    return ty ? typeLabel(ty, lang) : '';
  };

  const renderMonth = (m: number) => {
    const monthName = MONTHS[lang][m];
    const dim = daysInMonth(year, m);
    const mm = pad(m + 1);
    const mStart = `${year}-${mm}-01`;
    const mEnd = `${year}-${mm}-${pad(dim)}`;
    const list = monthEntries(data.entries, mStart, mEnd);
    const { map, count } = assignLanes(list);
    const lanes = Math.max(count, 1);

    const rows = [];
    for (let d = 1; d <= dim; d++) {
      const iso = `${year}-${mm}-${pad(d)}`;
      const dow = new Date(year, m, d).getDay();
      const cls = ['day-row'];
      if (dow === 0 || dow === 6) cls.push('weekend');
      if (iso === todayISO) cls.push('today');

      const active = list
        .filter((e) => e.startDate <= iso && iso <= e.endDate)
        .sort((a, b) => map.get(a.id)! - map.get(b.id)!);

      const bands = active.map((e) => {
        const segStart = e.startDate > mStart ? e.startDate : mStart;
        const segEnd = e.endDate < mEnd ? e.endDate : mEnd;
        const bandCls =
          'band' + (iso === segStart ? ' start' : '') + (iso === segEnd ? ' end' : '');
        const tip = `${e.name} · ${fmtISO(e.startDate)} – ${fmtISO(e.endDate)} · ${typeName(e.typeId)}`;
        return (
          <span
            key={e.id}
            className={bandCls}
            style={{ background: colorOf(e.typeId) }}
            title={tip}
          />
        );
      });

      const starters = active.filter((e) => {
        const segStart = e.startDate > mStart ? e.startDate : mStart;
        return iso === segStart;
      });

      rows.push(
        <div key={iso} className={cls.join(' ')}>
          <div className="bands" style={{ '--lanes': lanes } as CSSProperties}>
            {bands}
          </div>
          <span className="dnum">{d}</span>
          <span className="wday">{WEEKDAYS[lang][dow]}</span>
          {starters.length > 0 && (
            <span className="ename">
              {starters.map((e, i) => (
                <Fragment key={e.id}>
                  {i > 0 && (
                    <span className="ename-sep" aria-hidden="true">
                      {' · '}
                    </span>
                  )}
                  <span className="ename-part" style={{ color: colorOf(e.typeId) }}>
                    {e.name}
                  </span>
                </Fragment>
              ))}
            </span>
          )}
        </div>,
      );
    }

    return (
      <section className="month" key={m} aria-label={monthName}>
        <div className="month-name">{monthName}</div>
        <div className="days">{rows}</div>
      </section>
    );
  };

  return (
    <div className="print-sheet" aria-hidden="true">
      {[0, 1].map((half) => (
        <section className="print-page" key={half}>
          <header className="print-head">
            <span className="print-title">
              📅 {t('title')} · {year}
            </span>
            <span className="print-legend">
              <span className="legend-title">{t('legend')}:</span>
              {data.types.map((ty) => (
                <span key={ty.id} className="legend-item">
                  <span className="dot" style={{ background: ty.color }} />
                  {typeLabel(ty, lang)}
                </span>
              ))}
            </span>
          </header>
          <div className="print-grid">
            {Array.from({ length: 6 }, (_, i) => renderMonth(half * 6 + i))}
          </div>
        </section>
      ))}
    </div>
  );
}
