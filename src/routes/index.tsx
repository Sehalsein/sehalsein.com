import { createFileRoute } from "@tanstack/react-router";
import MinimalHome from "@/src/view/minimal/MinimalHome";

// Two variable families do all the work: Fraunces (wght / SOFT / WONK / opsz)
// for display, Recursive (CASL / MONO / slnt) for everything else.
const FONTS =
	"https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..900,0..100,0..1;1,9..144,100..900,0..100,0..1&family=Recursive:slnt,wght,CASL,CRSV,MONO@-15..0,300..1000,0..1,0..1,0..1&display=swap";

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [
			{ title: "Sehal Sein — engineer in Montreal" },
			{
				name: "description",
				content:
					"Lead engineer at Planned and co-founder of DGymBook, based in Montreal. Builds small apps and games on weekends.",
			},
		],
		links: [{ rel: "stylesheet", href: FONTS }],
	}),
	component: MinimalHome,
});
