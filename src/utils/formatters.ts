/**
 * Pure formatting and validation helpers shared across auth, dashboard, and workspace UIs.
 */
export interface PasswordStrengthResult {
  score: number;
  label: string;
  colorClass: string;
}

export function getPasswordStrength(pw: string): PasswordStrengthResult {
  if (!pw) return { score: 0, label: '', colorClass: 'bg-stone' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw)) score++;
  if (pw.length < 8) return { score: 1, label: 'Needs 8+ chars', colorClass: 'bg-crimson' };
  if (score <= 2) return { score: 2, label: 'Fair', colorClass: 'bg-warning-yellow' };
  if (score === 3) return { score: 3, label: 'Good', colorClass: 'bg-amber' };
  return { score: 4, label: 'Strong', colorClass: 'bg-verdant' };
}

export function extractInviteToken(rawToken: string): string {
  if (rawToken.includes('/join/')) {
    return rawToken.split('/join/').pop()?.trim() ?? '';
  }
  return rawToken.trim();
}

export function formatUpdatedRelative(dateStr: string): string {
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateStr).toLocaleDateString();
}
