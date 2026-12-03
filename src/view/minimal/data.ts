// Content for the /minimal homepage. Kept here so the page doesn't depend on
// the shape of the other homepage experiments' data.

export const WORK = [
	{ period: "2025—now", company: "Planned", role: "Lead Engineer" },
	{ period: "2022—now", company: "DGymBook", role: "Co-founder" },
	{ period: "2024", company: "Mino Games", role: "Senior Software Engineer" },
] as const;

export const PROJECTS = [
	{
		href: "https://strata.sehalsein.com",
		name: "strata",
		category: "apple app",
		description:
			"Turns the movies and shows you already own into a personal streaming service on iPhone, iPad, Mac, and Apple TV.",
	},
	{
		href: "https://finn.sehalsein.com",
		name: "finn",
		category: "family app",
		description:
			"A baby tracker the whole family can share, so feeds, naps, and diapers live in one place.",
	},
	{
		href: "/doom",
		name: "doom",
		category: "graphics experiment",
		description:
			"A software-rendered shooter with raycast walls, billboard sprites, and sound made at runtime.",
	},
] as const;
