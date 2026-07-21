export const PERMANENT_BLOCKED_SITES = ["instagram.com", "tiktok.com", "facebook.com"];

export function isPermanent(domain) {
  return PERMANENT_BLOCKED_SITES.includes(domain);
}
