export function mountHomeContent(): () => void {
	const root = document.querySelector<HTMLElement>(".home-content");
	if (!root) return () => {};
	const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-content-filter]"));
	const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-content-category]"));
	const extra = root.querySelector<HTMLElement>("[data-content-extra]");
	const empty = root.querySelector<HTMLElement>("[data-content-empty]");
	const onClick = (event: MouseEvent): void => {
		const button = (event.target as Element).closest<HTMLButtonElement>("[data-content-filter]");
		if (!button) return;
		const category = button.dataset.contentFilter;
		let visible = 0;
		for (const card of cards) {
			const show = category === "all" || card.dataset.contentCategory === category;
			card.hidden = !show;
			if (show) visible += 1;
		}
		for (const item of buttons) {
			const selected = item === button;
			item.classList.toggle("is-active", selected);
			item.setAttribute("aria-pressed", String(selected));
		}
		if (extra) extra.hidden = category !== "all";
		if (empty) empty.hidden = visible > 0;
	};
	root.addEventListener("click", onClick);
	return () => root.removeEventListener("click", onClick);
}
