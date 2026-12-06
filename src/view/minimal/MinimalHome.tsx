import {
	type CSSProperties,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import Link from "@/src/components/AppLink";
import { RESUME_DATA } from "@/src/data/resume";
import {
	EGG_TOTAL,
	LightsOut,
	ToastSlot,
	useEggs,
	useIdle,
	useSecretKeys,
} from "./eggs";
import { PROJECTS, WORK } from "./data";
import { clearChrome, paintChrome, type Theme, THEME_KEY } from "./theme";
import "./minimal.css";

const REDUCED = "(prefers-reduced-motion: reduce)";

const ROTATING = [
	"a streaming app",
	"a baby tracker",
	"a raycast shooter",
	"apps for my family",
	"little things for fun",
];

const vars = (v: Record<string, string | number>) => v as CSSProperties;

export default function MinimalHome() {
	const rootRef = useRef<HTMLDivElement>(null);
	const nameRef = useRef<HTMLHeadingElement>(null);
	const [theme, setTheme] = useState<Theme>("light");
	const [wonkMode, setWonkMode] = useState(false);
	const [lightsOut, setLightsOut] = useState(false);
	const [dozing, setDozing] = useState(false);
	const eggs = useEggs();
	const navigate = useNavigate();
	const doomArmed = useRef(0);
	const flicks = useRef<number[]>([]);
	const toggleRef = useRef<HTMLButtonElement>(null);
	const running = useRef<ViewTransition | null>(null);

	useSecretKeys({
		onKonami: () => {
			setWonkMode((on) => {
				if (on) eggs.say("wonk mode off", "everything back to sensible");
				else eggs.find("wonk", "wonk mode on");
				return !on;
			});
		},
		onWord: (word) => {
			if (word !== "doom") return;
			doomArmed.current = Date.now();
			eggs.find("doom", "doom detected", "press enter to play · esc to stay");
		},
		onKey: (key) => {
			if (key === "Escape") {
				doomArmed.current = 0;
				setLightsOut(false);
			}
			if (key === "Enter" && Date.now() - doomArmed.current < 5000) {
				doomArmed.current = 0;
				navigate({ to: "/doom" });
			}
		},
	});

	useIdle(
		nameRef,
		20_000,
		() => setDozing(true),
		() => {
			setDozing(false);
			eggs.find("nap", "you woke my name up");
		},
	);

	// A hello for people who open the console.
	useEffect(() => {
		console.log(
			"%chi, curious person.",
			"font: 500 22px Fraunces, Georgia, serif; color: #ff5a1f",
		);
		console.log(
			`%c${EGG_TOTAL} small secrets live on this page. hints: poke · ↑↑↓↓←→←→BA · type a game · flick the lights · sit still`,
			"font: 12px Recursive, ui-monospace, monospace; color: #8c8677",
		);
	}, []);

	// Page owns <html> while mounted so overscroll + view transitions match.
	// On a full load the route's head script has already set the theme before
	// paint; this picks it up, and covers client-side arrivals from /rooms.
	useEffect(() => {
		const html = document.documentElement;
		let initial: Theme = "light";
		const painted = html.dataset.mTheme;
		if (painted === "light" || painted === "dark") initial = painted;
		else {
			try {
				const saved = localStorage.getItem(THEME_KEY);
				if (saved === "light" || saved === "dark") initial = saved;
				else if (matchMedia("(prefers-color-scheme: dark)").matches) initial = "dark";
			} catch {}
		}
		html.classList.add("m-root");
		html.dataset.mTheme = initial;
		paintChrome(initial);
		setTheme(initial);
		return () => {
			html.classList.remove("m-root");
			delete html.dataset.mTheme;
			clearChrome();
		};
	}, []);

	const toggleTheme = useCallback(
		(button: HTMLElement) => {
			if (lightsOut) {
				setLightsOut(false);
				eggs.say("lights back on");
				return;
			}
			const now = Date.now();
			flicks.current = [...flicks.current.filter((t) => now - t < 2500), now];
			if (flicks.current.length >= 5) {
				flicks.current = [];
				setLightsOut(true);
				eggs.find("lights", "you broke the lights", "move around to look · esc to fix");
				return;
			}
			const next: Theme = theme === "light" ? "dark" : "light";
			const html = document.documentElement;
			const apply = () => {
				flushSync(() => setTheme(next));
				html.dataset.mTheme = next;
				paintChrome(next);
				try {
					localStorage.setItem(THEME_KEY, next);
				} catch {}
			};

			// A flick that lands mid-animation snaps straight to the next theme;
			// flicking fast should feel like a light switch, not a slideshow.
			if (running.current) {
				running.current.skipTransition();
				running.current = null;
				apply();
				return;
			}
			if (!document.startViewTransition || matchMedia(REDUCED).matches) {
				apply();
				return;
			}

			// Ink spills out of the toggle and floods the page.
			const r = button.getBoundingClientRect();
			const x = r.left + r.width / 2;
			const y = r.top + r.height / 2;
			const radius = Math.hypot(
				Math.max(x, innerWidth - x),
				Math.max(y, innerHeight - y),
			);
			const transition = document.startViewTransition(apply);
			running.current = transition;
			// rapid flicks skip earlier transitions; that's expected, not an error
			transition.finished
				.catch(() => {})
				.finally(() => {
					if (running.current === transition) running.current = null;
				});
			transition.ready.then(() => {
				html.animate(
					{
						clipPath: [
							`circle(0px at ${x}px ${y}px)`,
							`circle(${radius}px at ${x}px ${y}px)`,
						],
					},
					{
						duration: 700,
						easing: "cubic-bezier(.65,0,.35,1)",
						pseudoElement: "::view-transition-new(root)",
					},
				);
			}, () => {});
		},
		[theme, lightsOut, eggs],
	);

	// While a view transition runs, the browser sends every click to <html>,
	// so the toggle never sees them. Catch those and pass on the ones that
	// land on the toggle, or quick flicks (and the lights-out secret) get lost.
	const toggleLatest = useRef(toggleTheme);
	toggleLatest.current = toggleTheme;
	useEffect(() => {
		const onClick = (e: MouseEvent) => {
			const button = toggleRef.current;
			if (!running.current || !button || e.target !== document.documentElement) return;
			const r = button.getBoundingClientRect();
			const pad = 6;
			if (
				e.clientX >= r.left - pad &&
				e.clientX <= r.right + pad &&
				e.clientY >= r.top - pad &&
				e.clientY <= r.bottom + pad
			)
				toggleLatest.current(button);
		};
		document.addEventListener("click", onClick);
		return () => document.removeEventListener("click", onClick);
	}, []);

	useReveal(rootRef);

	return (
		<div className={`m${wonkMode ? " is-wonk" : ""}`} ref={rootRef}>
			<header className="m-top m-wrap m-mono">
				<a href="#top" className="m-mark" aria-label="Sehal Sein, top">
					<span className="m-mark-dot" aria-hidden="true" />
					sehal sein
				</a>
				<div className="m-top-right">
					<Clock />
					<button
						type="button"
						className="m-theme"
						ref={toggleRef}
						onClick={(e) => toggleTheme(e.currentTarget)}
						aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
					>
						<span className="m-theme-orb" aria-hidden="true" />
					</button>
				</div>
			</header>

			<main id="top">
				<Hero
					nameRef={nameRef}
					wonkMode={wonkMode}
					dozing={dozing}
					onAllPoked={() => eggs.find("letters", "you poked every letter")}
				/>
				<Work />
				<Made />
				<Contact />
			</main>

			<footer className="m-foot m-wrap m-mono">
				<span className="m-mute">
					set in <em>Fraunces</em> &amp; <em>Recursive</em>
					<span className="m-dot-sep" aria-hidden="true">·</span>
					<button type="button" className="m-secrets" onClick={eggs.hint}>
						{eggs.count}/{EGG_TOTAL} secrets found
					</button>
				</span>
				<span className="m-foot-links">
				<Link className="m-link" href="/rooms">
					the rooms version
				</Link>
				<button
					type="button"
					className="m-link"
					onClick={() =>
						window.scrollTo({
							top: 0,
							behavior: matchMedia(REDUCED).matches ? "auto" : "smooth",
						})
					}
				>
					back to top <span className="m-up">↑</span>
				</button>
				</span>
			</footer>
			<LightsOut on={lightsOut} />
			<ToastSlot toast={eggs.toast} />
		</div>
	);
}

/* ─────────────────────────── hero ─────────────────────────── */

type NameProps = {
	nameRef: RefObject<HTMLHeadingElement | null>;
	wonkMode: boolean;
	dozing: boolean;
	onAllPoked: () => void;
};

function Hero(props: NameProps) {
	return (
		<section className="m-hero m-wrap" aria-labelledby="m-name">
			<p className="m-status m-mono m-fade" style={vars({ "--delay": "0ms" })}>
				<span className="m-pulse" aria-hidden="true" />
				lead engineer at Planned, in Montréal
			</p>

			<Name {...props} />

			<div className="m-hero-foot">
				<p className="m-lede m-fade" style={vars({ "--delay": "900ms" })}>
					I&apos;m a lead engineer at Planned, I co-founded DGymBook, and on
					weekends I build{" "}
					<Rotator words={ROTATING} />.
				</p>
				<dl className="m-meta m-mono m-fade" style={vars({ "--delay": "1050ms" })}>
					<div>
						<dt className="m-mute">based in</dt>
						<dd>45.50° N, 73.57° W</dd>
					</div>
					<div>
						<dt className="m-mute">shipping since</dt>
						<dd>2018</dd>
					</div>
				</dl>
			</div>
		</section>
	);
}

const NAME_LINES = ["Sehal", "Sein"];

/**
 * The name is the toy. Letters swell toward the cursor (weight up, softness
 * down), arrive heavy and exhale to a light cut, and pop when clicked.
 */
function Name({ nameRef, wonkMode, dozing, onAllPoked }: NameProps) {
	const letters = useRef<HTMLSpanElement[]>([]);
	const wonk = useRef<number[]>([]);
	const kickRef = useRef<() => void>(() => {});
	const mode = useRef({ wonk: false, doze: false });
	const pokedSet = useRef(new Set<number>());
	const celebrated = useRef(false);
	const [ready, setReady] = useState(false);
	const [poked, setPoked] = useState(false);

	useEffect(() => {
		const els = letters.current;
		const reduced = matchMedia(REDUCED).matches;
		const state = els.map(() => ({ w: reduced ? 320 : 900, s: reduced ? 100 : 0 }));
		const start = performance.now();
		let pointer: { x: number; y: number } | null = null;
		let raf = 0;

		const tick = (now: number) => {
			raf = 0;
			const radius = Math.max(140, innerWidth * 0.16);
			// read everything, then write everything
			const rects = pointer ? els.map((el) => el.getBoundingClientRect()) : null;
			let moving = false;

			els.forEach((el, i) => {
				const awake = reduced || now - start > 700 + i * 75;
				let t = 0;
				if (!awake) {
					t = 1;
					moving = true;
				} else if (pointer && rects && !mode.current.doze) {
					const r = rects[i];
					const d = Math.hypot(
						pointer.x - (r.left + r.width / 2),
						pointer.y - (r.top + r.height / 2),
					);
					const k = Math.max(0, 1 - d / radius);
					t = k * k * (3 - 2 * k);
				}
				const rest = mode.current.doze ? 140 : 320;
				const tw = rest + (900 - rest) * t;
				const ts = 100 - 100 * t;
				const wk = mode.current.wonk ? 1 : (wonk.current[i] ?? 0);
				const st = state[i];
				st.w += (tw - st.w) * 0.12;
				st.s += (ts - st.s) * 0.12;
				if (Math.abs(tw - st.w) > 0.4 || Math.abs(ts - st.s) > 0.4) moving = true;
				el.style.fontVariationSettings = `"wght" ${st.w.toFixed(1)}, "SOFT" ${st.s.toFixed(1)}, "opsz" 144, "WONK" ${wk}`;
			});

			if (moving) raf = requestAnimationFrame(tick);
		};
		const kick = () => {
			if (!raf) raf = requestAnimationFrame(tick);
		};
		kickRef.current = kick;
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== "mouse") return;
			pointer = { x: e.clientX, y: e.clientY };
			kick();
		};
		const onLeave = () => {
			pointer = null;
			kick();
		};

		window.addEventListener("pointermove", onMove, { passive: true });
		window.addEventListener("scroll", kick, { passive: true });
		document.documentElement.addEventListener("pointerleave", onLeave);
		kick();

		const done = window.setTimeout(() => setReady(true), reduced ? 0 : 1700);

		return () => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("scroll", kick);
			document.documentElement.removeEventListener("pointerleave", onLeave);
			cancelAnimationFrame(raf);
			window.clearTimeout(done);
		};
	}, []);

	const bounce = useCallback((i: number) => {
		const el = letters.current[i];
		if (!el) return;
		el.classList.remove("is-pop");
		void el.offsetWidth; // restart the keyframes
		el.classList.add("is-pop");
	}, []);

	const pop = (i: number) => {
		wonk.current[i] = wonk.current[i] ? 0 : 1;
		bounce(i);
		kickRef.current(); // render the WONK flip even with a still cursor
		setPoked(true);
		pokedSet.current.add(i);
		if (!celebrated.current && pokedSet.current.size === letters.current.length) {
			celebrated.current = true;
			// a lap of honour, left to right
			letters.current.forEach((_, k) =>
				window.setTimeout(() => bounce(k), 500 + k * 70),
			);
			window.setTimeout(onAllPoked, 500);
		}
	};

	// wonk mode + napping feed the variable-font loop
	useEffect(() => {
		const wasDozing = mode.current.doze;
		mode.current = { wonk: wonkMode, doze: dozing };
		kickRef.current();
		if (wasDozing && !dozing) {
			// startled awake
			letters.current.forEach((_, k) => window.setTimeout(() => bounce(k), k * 45));
		}
	}, [wonkMode, dozing, bounce]);

	let n = 0;
	return (
		<div className="m-name-wrap">
			<h1
				id="m-name"
				ref={nameRef}
				className={`m-name${ready ? " is-ready" : ""}${dozing ? " is-dozing" : ""}`}
				aria-label="Sehal Sein"
			>
				{NAME_LINES.map((line) => (
					<span className="m-line" key={line} aria-hidden="true">
						{[...line].map((ch) => {
							const i = n++;
							return (
								<span
									key={i}
									className="m-letter"
									style={vars({ "--i": i })}
									ref={(el) => {
										if (el) letters.current[i] = el;
									}}
									onPointerDown={() => pop(i)}
									onAnimationEnd={(e) => {
										if (e.animationName === "m-pop")
											e.currentTarget.classList.remove("is-pop");
									}}
								>
									{ch}
								</span>
							);
						})}
					</span>
				))}
			</h1>
			<span className={`m-zzz${dozing ? " is-on" : ""}`} aria-hidden="true">
				<span>z</span>
				<span>z</span>
				<span>z</span>
			</span>
			<p
				className={`m-hint m-mono m-mute m-fade${poked ? " is-gone" : ""}`}
				style={vars({ "--delay": "1600ms" })}
				aria-hidden="true"
			>
				<span className="m-hint-arrow">↖</span> poke a letter
			</p>
		</div>
	);
}

function Rotator({ words }: { words: string[] }) {
	const [{ i, prev }, setState] = useState<{ i: number; prev: number | null }>({
		i: 0,
		prev: null,
	});
	const measure = useRef<HTMLSpanElement>(null);
	const [width, setWidth] = useState<number>();

	useEffect(() => {
		const id = window.setInterval(() => {
			if (document.hidden) return;
			setState((s) => ({ prev: s.i, i: (s.i + 1) % words.length }));
		}, 2400);
		return () => window.clearInterval(id);
	}, [words.length]);

	useLayoutEffect(() => {
		if (measure.current) setWidth(measure.current.offsetWidth);
	}, [i]);

	return (
		<span className="m-rot" style={width ? { width } : undefined}>
			<span className="m-rot-measure" ref={measure} aria-hidden="true">
				{words[i]}
			</span>
			{prev !== null && (
				<span className="m-rot-word is-out" key={`o${prev}-${i}`} aria-hidden="true">
					{[...words[prev]].map((c, k) => (
						<span key={k} style={vars({ "--k": k })}>
							{c === " " ? " " : c}
						</span>
					))}
				</span>
			)}
			<span className="m-rot-word is-in" key={`i${i}`}>
				{[...words[i]].map((c, k) => (
					<span key={k} style={vars({ "--k": k })} aria-hidden="true">
						{c === " " ? " " : c}
					</span>
				))}
				<span className="m-sr">{words[i]}</span>
			</span>
		</span>
	);
}

/* ─────────────────────────── work ─────────────────────────── */

function Work() {
	return (
		<section className="m-section m-wrap" aria-labelledby="m-work">
			<SectionHead id="m-work" n="01" title="work" count={WORK.length} />
			<ol className="m-list">
				{WORK.map((job, k) => (
					<li
						key={job.company}
						className="m-row m-work-row"
						data-reveal
						style={vars({ "--d": `${k * 90}ms` })}
					>
						<span className="m-mono m-mute m-period">{job.period}</span>
						<span className="m-serif m-company">{job.company}</span>
						<span className="m-role">{job.role}</span>
					</li>
				))}
			</ol>
		</section>
	);
}

/* ─────────────────────────── made ─────────────────────────── */

function Made() {
	const listRef = useRef<HTMLOListElement>(null);
	const pillRef = useRef<HTMLDivElement>(null);
	const labelRef = useRef<HTMLSpanElement>(null);
	useCursorPill(listRef, pillRef, labelRef);

	return (
		<section className="m-section m-wrap" aria-labelledby="m-made">
			<SectionHead id="m-made" n="02" title="things i made" count={PROJECTS.length} />
			<ol className="m-list m-made" ref={listRef}>
				{PROJECTS.map((item, k) => {
					const external = /^https?:/.test(item.href);
					return (
						<li
							key={item.name}
							className="m-row-wrap"
							data-reveal
							style={vars({ "--d": `${k * 70}ms` })}
						>
							<Link
								href={item.href}
								className="m-row m-made-row"
								data-pill={external ? "visit ↗" : "play →"}
							>
								<span className="m-mono m-mute m-idx">{String(k + 1).padStart(2, "0")}</span>
								<span className="m-made-main">
									<span className="m-serif m-made-name">{item.name}</span>
									<span className="m-made-desc">{item.description}</span>
								</span>
								<span className="m-mono m-mute m-cat">{item.category}</span>
								<span className="m-arrow" aria-hidden="true">
									{external ? "↗" : "→"}
								</span>
							</Link>
						</li>
					);
				})}
			</ol>
			<div className="m-pill m-mono" ref={pillRef} aria-hidden="true">
				<span ref={labelRef}>play →</span>
			</div>
		</section>
	);
}

function useCursorPill(
	listRef: RefObject<HTMLElement | null>,
	pillRef: RefObject<HTMLElement | null>,
	labelRef: RefObject<HTMLElement | null>,
) {
	useEffect(() => {
		const list = listRef.current;
		const pill = pillRef.current;
		const label = labelRef.current;
		if (!list || !pill || !label) return;
		if (!matchMedia("(pointer: fine)").matches) return;

		const pos = { x: 0, y: 0 };
		const target = { x: 0, y: 0 };
		let raf = 0;
		let fresh = true;

		const loop = () => {
			pos.x += (target.x - pos.x) * 0.2;
			pos.y += (target.y - pos.y) * 0.2;
			pill.style.translate = `${pos.x}px ${pos.y}px`;
			raf =
				Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.2
					? requestAnimationFrame(loop)
					: 0;
		};
		const onMove = (e: PointerEvent) => {
			target.x = e.clientX;
			target.y = e.clientY;
			if (fresh) {
				pos.x = target.x;
				pos.y = target.y;
				fresh = false;
			}
			const row = (e.target as HTMLElement).closest<HTMLElement>("[data-pill]");
			if (row?.dataset.pill && label.textContent !== row.dataset.pill)
				label.textContent = row.dataset.pill;
			pill.classList.toggle("is-on", !!row);
			if (!raf) raf = requestAnimationFrame(loop);
		};
		const onLeave = () => {
			pill.classList.remove("is-on");
			fresh = true;
		};

		list.addEventListener("pointermove", onMove);
		list.addEventListener("pointerleave", onLeave);
		return () => {
			list.removeEventListener("pointermove", onMove);
			list.removeEventListener("pointerleave", onLeave);
			cancelAnimationFrame(raf);
		};
	}, [listRef, pillRef, labelRef]);
}

/* ─────────────────────────── contact ─────────────────────────── */

function Contact() {
	const email = RESUME_DATA.email;
	const github = RESUME_DATA.social.find((s) => s.name === "Github")?.url;
	const linkedin = RESUME_DATA.social.find((s) => s.name === "LinkedIn")?.url;
	const [copied, setCopied] = useState(false);
	const timer = useRef(0);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(email);
		} catch {
			window.location.href = `mailto:${email}`;
			return;
		}
		setCopied(true);
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => setCopied(false), 2000);
	};

	useEffect(() => () => window.clearTimeout(timer.current), []);

	return (
		<section className="m-section m-wrap m-contact" aria-labelledby="m-hi">
			<SectionHead id="m-hi" n="03" title="say hi" />
			<div data-reveal>
				<button
					type="button"
					className={`m-email m-serif${copied ? " is-copied" : ""}`}
					onClick={copy}
				>
					{[...email].map((c, k) => (
						<span key={k} className="m-ch" style={vars({ "--i": k })} aria-hidden="true">
							{c}
						</span>
					))}
					<span className="m-sr">Copy {email}</span>
				</button>
				<p className="m-copy-hint m-mono">
					<span className={`m-check${copied ? " is-on" : ""}`} aria-hidden="true" />
					<Scramble text={copied ? "copied to clipboard" : "click to copy"} />
				</p>
			</div>
			<ul className="m-links m-mono" data-reveal style={vars({ "--d": "120ms" })}>
				{github && (
					<li>
						<a className="m-link" href={github} target="_blank" rel="noreferrer">
							github
						</a>
					</li>
				)}
				{linkedin && (
					<li>
						<a className="m-link" href={linkedin} target="_blank" rel="noreferrer">
							linkedin
						</a>
					</li>
				)}
				<li>
					<Link className="m-link" href="/resume">
						resume
					</Link>
				</li>
				<li>
					<Link className="m-link" href="/guestbook">
						guestbook
					</Link>
				</li>
			</ul>
		</section>
	);
}

/* ─────────────────────────── bits ─────────────────────────── */

function SectionHead({
	id,
	n,
	title,
	count,
}: {
	id: string;
	n: string;
	title: string;
	count?: number;
}) {
	return (
		<div className="m-head m-mono" data-reveal>
			<span className="m-mute">({n})</span>
			<h2 id={id}>{title}</h2>
			{count !== undefined && <span className="m-mute m-count">{count}</span>}
		</div>
	);
}

const GLYPHS = "abcdefghijklmnopqrstuvwxyz*+=/<>#%";

function Scramble({ text }: { text: string }) {
	const [out, setOut] = useState(text);
	const first = useRef(true);

	useEffect(() => {
		if (first.current) {
			first.current = false;
			return;
		}
		if (matchMedia(REDUCED).matches) {
			setOut(text);
			return;
		}
		const start = performance.now();
		const dur = 450;
		let raf = 0;
		const step = (now: number) => {
			const p = Math.min(1, (now - start) / dur);
			const settled = Math.floor(p * text.length);
			let s = "";
			for (let k = 0; k < text.length; k++) {
				s +=
					k < settled || text[k] === " "
						? text[k]
						: GLYPHS[(Math.random() * GLYPHS.length) | 0];
			}
			setOut(s);
			if (p < 1) raf = requestAnimationFrame(step);
		};
		raf = requestAnimationFrame(step);
		return () => cancelAnimationFrame(raf);
	}, [text]);

	return (
		<>
			<span aria-hidden="true">{out}</span>
			<span className="m-sr" aria-live="polite">
				{text}
			</span>
		</>
	);
}

const timeFmt =
	typeof Intl !== "undefined"
		? new Intl.DateTimeFormat("en-GB", {
				timeZone: "America/Toronto",
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
				hour12: false,
			})
		: null;

function Clock() {
	const [now, setNow] = useState<Date | null>(null);
	useEffect(() => {
		setNow(new Date());
		const id = window.setInterval(() => setNow(new Date()), 1000);
		return () => window.clearInterval(id);
	}, []);
	const str = now && timeFmt ? timeFmt.format(now) : "00:00:00";
	const leet = str.startsWith("13:37");
	return (
		<span className="m-clock-wrap">
			<span className={`m-clock-label${leet ? " is-leet" : ""}`}>
				{leet ? "leet" : "mtl"}
			</span>{" "}
		<span className="m-clock" aria-label={`Montreal time ${str}`}>
			{[...str].map((c, k) =>
				/\d/.test(c) ? (
					<span className="m-digit" key={k} aria-hidden="true">
						<span className="m-digit-col" style={vars({ "--n": c })}>
							{"0123456789".split("").map((d) => (
								<span key={d}>{d}</span>
							))}
						</span>
					</span>
				) : (
					<span key={k} className="m-colon" aria-hidden="true">
						{c}
					</span>
				),
			)}
		</span>
		</span>
	);
}

function useReveal(rootRef: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
		if (matchMedia(REDUCED).matches) {
			for (const el of els) el.classList.add("is-in");
			return;
		}
		root.classList.add("has-motion");
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add("is-in");
					io.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -10%", threshold: 0.1 },
		);
		for (const el of els) io.observe(el);
		return () => io.disconnect();
	}, [rootRef]);
}
