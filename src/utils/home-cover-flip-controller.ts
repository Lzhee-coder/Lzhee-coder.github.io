import { gsap } from "gsap";

/** 将封面翻转限定在首屏，完成后直接滚入内容区。 */
export function mountCoverFlip(): () => void {
	const hero = document.querySelector<HTMLElement>(".home-hero--cover-only");
	const stage = document.querySelector<HTMLElement>(".home-cover-stage");
	const content = document.querySelector<HTMLElement>(".home-content");
	const enter = hero?.querySelector<HTMLAnchorElement>("[data-cover-enter]");
	if (!hero || !stage) {
		return () => {};
	}
	if (document.documentElement.dataset.blogCoverSeen === "1") {
		return () => {};
	}
	if (!window.matchMedia("(min-width: 769px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		const remember = () => {
			try { sessionStorage.setItem("blog-cover-seen", "1"); } catch { /* 存储不可用时不影响浏览 */ }
		};
		const onScroll = () => { if (hero.getBoundingClientRect().bottom <= 0) remember(); };
		enter?.addEventListener("click", remember);
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => { enter?.removeEventListener("click", remember); window.removeEventListener("scroll", onScroll); };
	}
	const cards = gsap.utils.toArray<HTMLElement>(
		"[data-hero-cover-card]",
		hero,
	);
	if (!cards.length) return () => {};
	if (content) content.inert = true;
	let opened = false;
	let transitioning = false;
	let timeline: gsap.core.Timeline | undefined;
	const context = gsap.context(() => {
		timeline = gsap.timeline({
			paused: true,
			onComplete: () => {
				opened = true;
				transitioning = false;
				if (content) content.inert = false;
				if (document.activeElement === enter) content?.querySelector<HTMLElement>("[data-content-filter]")?.focus({ preventScroll: true });
				try { sessionStorage.setItem("blog-cover-seen", "1"); } catch { /* 存储不可用时不影响浏览 */ }
			},
			onReverseComplete: () => { opened = false; transitioning = false; },
		});
		timeline.to(cards, {
			rotationX: -180,
			duration: 1,
			stagger: { each: 0.025, from: "random" },
			ease: "power2.inOut",
		});
		timeline.set(hero, { autoAlpha: 0 });
	}, hero);
	const onWheel = (event: WheelEvent): void => {
		if (transitioning) { event.preventDefault(); return; }
		if (Math.abs(event.deltaY) < 1 || stage.getBoundingClientRect().top < -2) return;
		if ((!opened && event.deltaY > 0) || (opened && event.deltaY < 0)) {
			event.preventDefault();
			transitioning = true;
			if (opened) { if (content) content.inert = true; timeline?.reverse(); } else timeline?.play();
		}
	};
	const onKey = (event: KeyboardEvent): void => {
		if (opened || transitioning || stage.getBoundingClientRect().top < -2) return;
		if (!["ArrowDown", "PageDown", " "].includes(event.key)) return;
		if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, button, a, [contenteditable=true]")) return;
		event.preventDefault();
		transitioning = true;
		timeline?.play();
	};
	const onEnter = (event: MouseEvent): void => { event.preventDefault(); if (!opened && !transitioning) { transitioning = true; timeline?.play(); } };
	enter?.addEventListener("click", onEnter);
	window.addEventListener("wheel", onWheel, { passive: false });
	window.addEventListener("keydown", onKey);
	return () => {
		window.removeEventListener("wheel", onWheel);
		window.removeEventListener("keydown", onKey);
		enter?.removeEventListener("click", onEnter);
		if (content) content.inert = false;
		context.revert();
	};
}
