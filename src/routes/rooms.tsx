import { createFileRoute } from "@tanstack/react-router";
import HomePage from "@/src/view/home/HomePage";

// The previous homepage: a scroll through the couch, the nursery, the gym and
// the toy drawer.
export const Route = createFileRoute("/rooms")({
	head: () => ({
		meta: [
			{ title: "Sehal Sein — the rooms" },
			{
				name: "description",
				content:
					"Engineer in Montreal. I build Strata, Finn, and DGymBook, plus a drawer full of browser experiments.",
			},
		],
	}),
	component: HomePage,
});
