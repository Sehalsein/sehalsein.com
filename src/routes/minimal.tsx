import { createFileRoute, redirect } from "@tanstack/react-router";

// The prototype graduated to the homepage; keep old preview links working.
export const Route = createFileRoute("/minimal")({
	beforeLoad: () => {
		throw redirect({ to: "/", statusCode: 301 });
	},
});
