import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/oswald/index.css";
import "./globals.css";
export const metadata = {
  title: "Melt Your Limits",
  description: "Everything holding you back can melt away.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
