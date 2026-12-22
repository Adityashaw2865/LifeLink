import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: 'LifeLink – Organ Donation Platform',
  description: 'Educational organ donation management platform. Not for real medical use.',
};

// Apply the saved theme before first paint to avoid a flash.
const themeScript = "try{var t=localStorage.getItem('ll-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
