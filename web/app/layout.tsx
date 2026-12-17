import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "./i18n/LanguageProvider";
import "./globals.css";

export const metadata: Metadata = {
    title: "LED Matrix",
    description: "Control your LED matrix: live picture, power, brightness and modules",
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en">
            <body>
                <LanguageProvider>{children}</LanguageProvider>
            </body>
        </html>
    );
}
