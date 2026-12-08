import './globals.css';

export const metadata = {
  title: 'SoleCraft — Modern Shoe Care & Laundry Cloud Platform',
  description: 'Sistem Informasi Manajemen Perawatan Sepatu Berbasis Cloud Computing (Next.js, Neon PostgreSQL, Vercel)',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
