import "./globals.css";

export const metadata = {
  title: "IPST Academy Rewards — Admin Panel",
  description:
    "Academy Rewards Administration Portal for managing students, courses, points, referrals, rewards, and attendance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
