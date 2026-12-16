// Validate sessions with Supabase Auth. Browser claims and user_metadata are never trusted.
function authConfiguration() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  let url;
  try { url = new URL(process.env.SUPABASE_URL); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || !key?.startsWith('sb_publishable_')) return null;
  return { origin: url.origin, key };
}

function failure(statusCode) {
  return Object.assign(new Error(statusCode === 401 ? 'Sign in again to continue.' : 'Account sign-in is temporarily unavailable.'), {statusCode});
}

async function requireAccount(req) {
  const authorization = req.get('authorization') || '';
  if (authorization.length > 8192 || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) throw failure(401);
  const config = authConfiguration();
  if (!config) throw failure(503);
  let response;
  try {
    response = await fetch(config.origin + '/auth/v1/user', {
      headers: {apikey:config.key, Authorization:authorization},
      redirect:'error', signal:AbortSignal.timeout(5000)
    });
  } catch { throw failure(503); }
  if (response.status === 401 || response.status === 403) throw failure(401);
  if (!response.ok) throw failure(503);
  let user;
  try { user = await response.json(); } catch { throw failure(503); }
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(user?.id || '') ||
      user.aud !== 'authenticated' || user.is_anonymous ||
      typeof user.email !== 'string' || user.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email) || !Number.isFinite(Date.parse(user.email_confirmed_at))) throw failure(401);
  return {id:user.id, email:user.email, emailConfirmedAt:user.email_confirmed_at};
}

module.exports = {authConfiguration, requireAccount};
