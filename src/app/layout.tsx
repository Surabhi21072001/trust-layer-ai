export const metadata = { title: 'Prompt Trust Engine' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: '#181818', overflow: 'hidden' }}>
        {children}
      </body>
    </html>
  );
}
