import { campaignEnabled } from '../../_lib/campaigns.js';
export async function onRequest(context) {
  // Shared images, styles and scripts must remain available to other pages.
  if(/\.(?:css|js|png|jpe?g|webp|gif|svg|ico|woff2?|mp4|webm|json)$/i.test(new URL(context.request.url).pathname))return context.next();
  if (!(await campaignEnabled(context.env.LIVE_DB, 'boasfestas26'))) {
    return new Response(null, {status:302, headers:{Location:new URL('/', context.request.url).href, 'Cache-Control':'no-store, max-age=0'}});
  }
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store, max-age=0');
  return new Response(response.body, {status:response.status, statusText:response.statusText, headers});
}
