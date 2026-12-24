/* Claro/Escuro: segue o computador da pessoa até ela escolher. */
(() => {
  const r = document.documentElement, le = () => { try { return localStorage.getItem('tema'); } catch { return null; } };
  const escuro = matchMedia('(prefers-color-scheme: dark)'), atual = () => le() || (escuro.matches ? 'escuro' : 'claro');
  const aplica = () => { r.dataset.tema = atual(); document.querySelectorAll('.tema button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === r.dataset.tema)); };
  aplica(); escuro.addEventListener('change', aplica); document.addEventListener('DOMContentLoaded', aplica);
  document.addEventListener('click', e => { const b = e.target.closest('.tema button'); if (!b) return; try { localStorage.setItem('tema', b.dataset.tema); } catch { } r.dataset.tema = b.dataset.tema; aplica(); });
})();
