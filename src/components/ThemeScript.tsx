// Inline script injected before paint to prevent flash of wrong theme.
export function ThemeScript() {
  const code = `(() => { try {
    const stored = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = stored || (prefersDark ? 'dark' : 'light');
    if (theme === 'dark') document.documentElement.classList.add('dark');
  } catch (_) {} })();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
