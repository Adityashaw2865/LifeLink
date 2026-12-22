'use client';
export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = getComputedStyle(root).colorScheme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('ll-theme', next); } catch {}
  };
  return <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">◐</button>;
}
