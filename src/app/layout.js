import './globals.css';

export const metadata = {
  title: 'Qaseer Backoffice',
  description: 'Admin panel restoran Qaseer',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Rubik:wght@800;900&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
