import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "./globals.css";
import { IntroProvider } from "@/components/intro/IntroContext";
import { OpticalGlassDefs } from "@/components/ui/OpticalGlassDefs";
import { RubberButtonTracker } from "@/components/ui/RubberButtonTracker";

export const metadata: Metadata = {
  title: {
    default: "HOUSE OF REVA | Luxury Couture & Handloom Sarees",
    template: "%s | HOUSE OF REVA",
  },
  description:
    "Discover HOUSE OF REVA — heirloom handwoven sarees, kurtis, co-ord sets, bridal couture, and luminous silk silhouettes presented in a serene liquid-glass digital atelier.",
  icons: {
    icon: "/brand/logo.png",
    apple: "/brand/logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#EFE2D5",
};

const INTRO_PREHYDRATION_SCRIPT = `
(function() {
  try {
    var path = window.location.pathname || '/';
    if (path !== '/' && path !== '') {
      document.documentElement.removeAttribute('data-intro-active');
      document.documentElement.style.overflow = '';
      document.documentElement.style.touchAction = '';
      return;
    }
    var params = new URLSearchParams(window.location.search);
    var forceIntro = params.get('intro') === '1';
    var seen = window.sessionStorage.getItem('hor_intro_seen') === '1';
    if (forceIntro || !seen) {
      document.documentElement.setAttribute('data-intro-active', 'true');
    } else {
      document.documentElement.removeAttribute('data-intro-active');
    }
  } catch (e) {}
})();
`.trim();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light" />
        <link rel="preload" href="/brand/logo.png" as="image" />
        <link rel="preload" href="/images/hero-couture.jpg" as="image" fetchPriority="high" />
        <script dangerouslySetInnerHTML={{ __html: INTRO_PREHYDRATION_SCRIPT }} />
      </head>
      <body className="silk-atmosphere min-h-dvh antialiased selection:bg-[#491012] selection:text-[#FAF5F0]">
        <OpticalGlassDefs />
        <RubberButtonTracker />
        <IntroProvider>{children}</IntroProvider>
      </body>
    </html>
  );
}
