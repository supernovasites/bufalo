import { recordNagproEvent } from '../_lib/nagpro-performance.js';

export async function onRequestPost({request, env}) {
  try {
    return await recordNagproEvent(request, env.LIVE_DB);
  } catch {
    return new Response(null, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
