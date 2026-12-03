import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

export type EggId = "letters" | "wonk" | "doom" | "lights" | "nap";

const STORE_KEY = "minimal-eggs";
const ORDER: EggId[] = ["letters", "wonk", "doom", "lights", "nap"];
export const EGG_TOTAL = ORDER.length;

const HINTS: Record<EggId, string> = {
	letters: "every letter in my name wants a poke",
	wonk: "old cheat codes still work here",
	doom: "try typing the name of a game",
	lights: "the light switch hates being flicked",
	nap: "sit very still and watch my name",
};

export type Toast = { id: number; text: string; note?: string; on: boolean };

/** Tracks which secrets a visitor has found, and speaks through one toast. */
export function useEggs() {
	const found = useRef(new Set<EggId>());
	const [count, setCount] = useState(0);
	const [toast, setToast] = useState<Toast | null>(null);
	const timer = useRef(0);

	useEffect(() => {
		try {
			const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]");
			if (Array.isArray(saved)) {
				for (const id of saved) if (ORDER.includes(id)) found.current.add(id);
			}
		} catch {}
		setCount(found.current.size);
		return () => window.clearTimeout(timer.current);
	}, []);

	const say = useCallback((text: string, note?: string, ms = 3200) => {
		window.clearTimeout(timer.current);
		setToast({ id: Date.now(), text, note, on: true });
		timer.current = window.setTimeout(
			() => setToast((t) => (t ? { ...t, on: false } : t)),
			ms,
		);
	}, []);

	const find = useCallback(
		(id: EggId, text: string, note?: string) => {
			const isNew = !found.current.has(id);
			found.current.add(id);
			const n = found.current.size;
			setCount(n);
			try {
				localStorage.setItem(STORE_KEY, JSON.stringify([...found.current]));
			} catch {}
			if (note) say(text, note, 5000);
			else if (!isNew) say(text);
			else if (n === EGG_TOTAL) say(text, "that's all five. thanks for playing.", 4500);
			else say(text, `secret ${n} of ${EGG_TOTAL}`);
		},
		[say],
	);

	const hint = useCallback(() => {
		const left = ORDER.filter((id) => !found.current.has(id));
		if (!left.length) {
			say("you found every secret", "nothing left to hide");
			return;
		}
		const pick = left[Math.floor(Math.random() * left.length)];
		say(`hint: ${HINTS[pick]}`);
	}, [say]);

	return { count, toast, say, find, hint };
}

export function ToastSlot({ toast }: { toast: Toast | null }) {
	return (
		<div className="m-toast-slot" role="status" aria-live="polite">
			{toast && (
				<div key={toast.id} className={`m-toast m-mono${toast.on ? " is-on" : ""}`}>
					<span>{toast.text}</span>
					{toast.note && <span className="m-toast-note">{toast.note}</span>}
				</div>
			)}
		</div>
	);
}

/** A flashlight that follows the pointer while the lights are out. */
export function LightsOut({ on }: { on: boolean }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = ref.current;
		if (!el || !on) return;
		el.style.setProperty("--x", `${innerWidth / 2}px`);
		el.style.setProperty("--y", `${innerHeight / 2.4}px`);
		const move = (e: PointerEvent) => {
			el.style.setProperty("--x", `${e.clientX}px`);
			el.style.setProperty("--y", `${e.clientY}px`);
		};
		window.addEventListener("pointermove", move, { passive: true });
		return () => window.removeEventListener("pointermove", move);
	}, [on]);

	return <div ref={ref} className={`m-lights${on ? " is-on" : ""}`} aria-hidden="true" />;
}

const KONAMI = [
	"ArrowUp",
	"ArrowUp",
	"ArrowDown",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"ArrowLeft",
	"ArrowRight",
	"b",
	"a",
];

/** Listens for the cheat code and for words typed at the page. */
export function useSecretKeys(handlers: {
	onKonami: () => void;
	onWord: (word: string) => void;
	onKey?: (key: string) => void;
}) {
	const latest = useRef(handlers);
	latest.current = handlers;

	useEffect(() => {
		let step = 0;
		let typed = "";
		const words = ["doom"];

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			const target = e.target;
			if (
				target instanceof Element &&
				target.closest("input, textarea, select, [contenteditable]")
			)
				return;
			const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

			if (key === KONAMI[step]) {
				step += 1;
				if (step === KONAMI.length) {
					step = 0;
					latest.current.onKonami();
				}
			} else {
				step = key === KONAMI[0] ? 1 : 0;
			}

			if (/^[a-z]$/.test(key)) {
				typed = (typed + key).slice(-12);
				for (const word of words) {
					if (typed.endsWith(word)) {
						typed = "";
						latest.current.onWord(word);
					}
				}
			}
			latest.current.onKey?.(key);
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);
}

/**
 * Calls onDoze after `ms` without any input while the target is on screen,
 * and onWake on the first input after that.
 */
export function useIdle(
	targetRef: RefObject<HTMLElement | null>,
	ms: number,
	onDoze: () => void,
	onWake: () => void,
) {
	const latest = useRef({ onDoze, onWake });
	latest.current = { onDoze, onWake };

	useEffect(() => {
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		let timer = 0;
		let dozing = false;

		const arm = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				const el = targetRef.current;
				const visible =
					el && !document.hidden && el.getBoundingClientRect().bottom > 0;
				if (!visible) {
					arm();
					return;
				}
				dozing = true;
				latest.current.onDoze();
			}, ms);
		};
		const activity = () => {
			if (dozing) {
				dozing = false;
				latest.current.onWake();
			}
			arm();
		};

		const events = ["pointermove", "pointerdown", "keydown", "scroll", "wheel"] as const;
		for (const ev of events) window.addEventListener(ev, activity, { passive: true });
		document.addEventListener("visibilitychange", arm);
		arm();
		return () => {
			window.clearTimeout(timer);
			for (const ev of events) window.removeEventListener(ev, activity);
			document.removeEventListener("visibilitychange", arm);
		};
	}, [targetRef, ms]);
}
