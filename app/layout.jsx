import "./globals.css";

export const metadata = {
  title: "SEA Trend Pulse — Southeast Asia video & product trends",
  description:
    "Dashboard of trending TikTok, YouTube and Facebook videos plus trending products on TikTok Shop and Shopee across Southeast Asia.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
