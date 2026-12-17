import type { NextConfig } from "next";
import { withCodeatorium } from "codeatorium-ui/next/config";

const nextConfig: NextConfig = {
    // Standalone build: only the files needed at runtime end up in the Docker image
    output: "standalone",
    // no AGENTS.md from next dev: the project does not use AI agents inside the repository
    agentRules: false,
};

// Template: compiles codeatorium-ui and passes versions and build date to the app.
// support: "Support & Feedback" in the settings, sent via the support relay
export default withCodeatorium(nextConfig, {
    appName: "LED Matrix",
    copyrightYear: 2026,
    support: {
        project: "led-matrix",
        categories: ["bug", "design", "feature-request"],
    },
});
