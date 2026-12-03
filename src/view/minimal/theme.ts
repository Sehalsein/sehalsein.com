export type Theme = "light" | "dark";

export const THEME_KEY = "minimal-theme";

/** Browser chrome colour per theme; matches --paper in minimal.css. */
export const THEME_COLOR: Record<Theme, string> = {
	light: "#f3efe6",
	dark: "#12110d",
};

/**
 * The page keeps its own theme-color tag at the top of <head>, where the
 * browser reads it first. The route's head script adds it before paint; it is
 * separate from the router-managed tag because React would orphan that one if
 * its content changed before hydration.
 */
export const CHROME_ID = "m-chrome";

export function paintChrome(theme: Theme) {
	let tag = document.getElementById(CHROME_ID) as HTMLMetaElement | null;
	if (!tag) {
		tag = document.createElement("meta");
		tag.name = "theme-color";
		tag.id = CHROME_ID;
		document.head.prepend(tag);
	}
	tag.content = THEME_COLOR[theme];
}

export function clearChrome() {
	document.getElementById(CHROME_ID)?.remove();
}
