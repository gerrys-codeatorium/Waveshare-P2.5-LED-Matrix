"use client";

import { TabBar, type TabBarItem } from "codeatorium-ui/next";
import { useLanguage } from "../i18n/LanguageProvider";

export type TabId = "live" | "modules" | "hardware" | "host";

interface MainTabsProps {
    activeTab: TabId;
    onChange: (tab: TabId) => void;
}

export default function MainTabs({ activeTab, onChange }: MainTabsProps) {
    const { t } = useLanguage();

    const tabs: TabBarItem<TabId>[] = [
        {
            id: "live",
            label: t.tabs.live,
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="12" rx="1.5" />
                    <path d="M8 21h8M12 17v4" />
                    <circle cx="12" cy="11" r="2" />
                </svg>
            ),
        },
        {
            id: "modules",
            label: t.tabs.modules,
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="4" rx="1" />
                    <rect x="3" y="10" width="18" height="4" rx="1" />
                    <rect x="3" y="16" width="18" height="4" rx="1" />
                </svg>
            ),
        },
        {
            id: "hardware",
            label: t.tabs.hardware,
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="1.5" />
                    <path d="M3 12h18M12 3v18" />
                </svg>
            ),
        },
        {
            id: "host",
            label: t.tabs.host,
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="6" y="6" width="12" height="12" rx="1.5" />
                    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
                </svg>
            ),
        },
    ];

    return <TabBar tabs={tabs} activeId={activeTab} onChange={onChange} />;
}
