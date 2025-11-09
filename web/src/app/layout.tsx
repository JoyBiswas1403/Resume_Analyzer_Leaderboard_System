export const metadata = {
  title: "Resume Analyzer",
  description: "AI-powered resume analyzer",
};

// load global styles
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
