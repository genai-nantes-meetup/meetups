import site from '../../data/site.json';
import { useEffect, useState } from 'react';
import { type Lang } from '../../i18n';
import { featuredMeetup, type LocalTalk } from '../../lib/site/featured-meetup';
import { parisTime, refreshMs, type CalendarEvent } from '../../lib/site/meetup-calendar';

type Props = { local: LocalTalk[]; initialCalendar: CalendarEvent[] | null; initialTime: string; lang: Lang };

export default function FeaturedTalk({ local, initialCalendar, initialTime, lang }: Props) {
  const [calendar, setCalendar] = useState(initialCalendar);
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      setNow(parisTime(new Date()));
      pending = true;
      try {
        const response = await fetch('/api/meetup-calendar', { signal: controller.signal });
        if (response.ok) {
          const updates: CalendarEvent[] | null = await response.json();
          if (Array.isArray(updates)) setCalendar(updates);
        }
      } catch { /* Keep the last known calendar and continue expiring its entries. */ }
      finally { pending = false; }
    }
    void refresh();
    const poll = window.setInterval(refresh, refreshMs);
    const clock = window.setInterval(() => setNow(parisTime(new Date())), 1000 * 30);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(poll);
      window.clearInterval(clock);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const feature = featuredMeetup(local, calendar, now, lang);
  const fr = lang === 'fr';
  const label = feature?.upcoming ? (fr ? 'Prochain meetup' : 'Next meetup') : (fr ? 'Dernier meetup' : 'Latest meetup');
  if (!feature) return <a className="ticket-link" href={site.links.meetup}>
    {fr ? 'Suivre les prochaines dates' : 'Follow upcoming dates'}<span aria-hidden="true">↗</span>
  </a>;
  return <a className="featured-event" href={feature.url}>
    <img className="ticket-cover" src={feature.cover} alt="" width="960" height="540" fetchPriority="high" />
    <div className="ticket-stub">
      <div className="ticket-details">
        <p className="ticket-meta"><span className="status-dot" />{label}<span aria-hidden="true">/</span><time dateTime={feature.date}>{feature.dateLabel}</time></p>
        <span className="ticket-title">{feature.title}</span>
        {feature.upcoming && feature.venue && <p className="ticket-venue">{feature.venue}</p>}
      </div>
      <span className="ticket-control" aria-hidden="true">{feature.upcoming ? '↗' : '→'}</span>
    </div>
  </a>;
}
