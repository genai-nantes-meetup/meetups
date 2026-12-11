// Astro dev and static-only previews. Cloudflare serves the same URL with a Pages Function.
import { calendarResponse } from '../../lib/site/meetup-calendar';
export const GET = calendarResponse;
