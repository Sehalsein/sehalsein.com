import { createFileRoute } from "@tanstack/react-router";
import MinimalHome from "@/src/view/minimal/MinimalHome";
import { CHROME_ID, THEME_COLOR, THEME_KEY } from "@/src/view/minimal/theme";
import frauncesUrl from "@/src/view/minimal/fonts/fraunces.woff2?url";
import recursiveUrl from "@/src/view/minimal/fonts/recursive.woff2?url";

const SITE = "https://sehalsein.com";
const TITLE = "Sehal Sein — engineer in Montreal";
const DESCRIPTION =
	"Lead engineer at Planned and co-founder of DGymBook, based in Montreal. Builds small apps and games on weekends.";

// Runs before first paint so a saved (or system) dark theme never flashes
// the light page first. MinimalHome keeps <html> in sync after hydration.
const applyTheme = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var h=document.documentElement;h.classList.add("m-root");h.dataset.mTheme=t;var m=document.createElement("meta");m.name="theme-color";m.id=${JSON.stringify(CHROME_ID)};m.content=${JSON.stringify(THEME_COLOR)}[t];document.head.prepend(m)}catch(e){}`;

const preload = (href: string) => ({
	rel: "preload",
	as: "font",
	type: "font/woff2",
	href,
	crossOrigin: "anonymous" as const,
});

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [
			{ title: TITLE },
			{ name: "description", content: DESCRIPTION },
			{ name: "theme-color", content: THEME_COLOR.light },
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: "Sehal Sein" },
			{ property: "og:url", content: `${SITE}/` },
			{ property: "og:title", content: "Sehal Sein" },
			{ property: "og:description", content: DESCRIPTION },
			{ property: "og:image", content: `${SITE}/og.png` },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:alt", content: "Sehal Sein, lead engineer in Montréal" },
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:title", content: "Sehal Sein" },
			{ name: "twitter:description", content: DESCRIPTION },
			{ name: "twitter:image", content: `${SITE}/og.png` },
		],
		links: [
			{ rel: "canonical", href: `${SITE}/` },
			// The name is the largest thing on the page; don't make it wait.
			preload(frauncesUrl),
			preload(recursiveUrl),
		],
		scripts: [{ children: applyTheme }],
	}),
	component: MinimalHome,
});
