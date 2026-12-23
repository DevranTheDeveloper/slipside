// Davet bağlantısı (yalnızca herkese açık sitede) ve panoya kopyalama.
export const link = code => window.__SITE && /^[A-Z2-9]{5}$/.test(code || '') ? `${location.origin}/${code}` : '';
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { }
  const a = document.createElement('textarea'), at = document.activeElement; a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); at?.focus?.({ preventScroll: true }); return ok;
}
