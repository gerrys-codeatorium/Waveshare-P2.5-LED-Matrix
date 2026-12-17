"use client";

import { useState } from "react";
import { AppFooter, SettingsButton, useTheme } from "codeatorium-ui/next";
import ControllerSetting from "./components/ControllerSetting";
import LanguageSetting from "./components/LanguageSetting";
import MainTabs, { type TabId } from "./components/MainTabs";
import LiveTab from "./components/tabs/LiveTab";
import ModulesTab from "./components/tabs/ModulesTab";
import { useLanguage } from "./i18n/LanguageProvider";

export default function Home() {
    const theme = useTheme();
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState<TabId>("live");

    if (!theme.isReady) return <div className="app-loading" />;

    return (
        <div className={theme.rootClass}>
            <main className="app-frame">
                <div className="app-frame__content">
                    <div className="header header--app">
                        <h1 className="header__logo">LED Matrix</h1>
                        <div className="header__actions">
                            <SettingsButton theme={theme}>
                                <ControllerSetting />
                                <LanguageSetting />
                            </SettingsButton>
                        </div>
                    </div>

                    <MainTabs activeTab={activeTab} onChange={setActiveTab} />

                    <div className="card app-frame__main">
                        {activeTab === "live" && <LiveTab />}
                        {activeTab === "modules" && <ModulesTab />}
                        {activeTab !== "live" && activeTab !== "modules" && <p className="placeholder">{t.placeholder}</p>}
                    </div>

                    <AppFooter />
                </div>
            </main>
        </div>
    );
}
