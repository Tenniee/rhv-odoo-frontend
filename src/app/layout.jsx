// frontend/src/app/layout.jsx
import "./globals.css";
import { AuthProvider } from "@/lib/AuthProvider";

export const metadata = {
  title: "Redeemers Health Village",
  description: "Hospital management system",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f2a6b",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}