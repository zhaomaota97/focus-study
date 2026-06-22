// Optional Logto login — browsing stays public; authentication only (no API resource).
// Values are inlined at build time (NEXT_PUBLIC_*), falling back to the production tenant.
export const logtoConfig = {
  endpoint: process.env.NEXT_PUBLIC_LOGTO_ENDPOINT || 'https://auth.focus.beer/',
  appId: process.env.NEXT_PUBLIC_LOGTO_APP_ID || 'p0oq24gffl7fbe2t9e61s',
};
