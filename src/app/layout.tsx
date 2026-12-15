import type { Metadata } from "next";
import "@/styles/globals.css";
import { WorkspaceProvider } from "@/lib/data/store";

export const metadata: Metadata = {
  title: "ProductPulse AI — Product Intelligence Platform",
  description:
    "Transform unstructured customer feedback into evidence-backed, prioritized product insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
