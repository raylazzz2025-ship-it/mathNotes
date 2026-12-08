export default class CanvasContextualMenu {
    private htmlElement: HTMLDivElement;
    private canvas: HTMLCanvasElement | null = null;

    constructor() {
        this.htmlElement = document.createElement("div");
        this.htmlElement.classList.add("contextual-menu");
        this.htmlElement.setAttribute("role", "group");
        this.htmlElement.setAttribute("aria-label", "Menu contextuel");
        document.body.appendChild(this.htmlElement);
    }

    Initialize(canvas: HTMLCanvasElement): void {
        this.canvas = canvas;

        canvas.addEventListener("contextmenu", (event: MouseEvent) => {
            event.preventDefault();
        });
        this.htmlElement.addEventListener("contextmenu", (event: MouseEvent) => {
            event.preventDefault();
        });
        document.addEventListener("click", (event: MouseEvent) => {
            if (!this.htmlElement.contains(event.target as Node)) {
                this.htmlElement.style.display = "none";
            }
        });
    }

    Open(position: { x: number; y: number }, options: { [key: string]: () => void }): void {
        this.htmlElement.replaceChildren();

        const entries = Object.entries(options);
        if (entries.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.classList.add("contextual-menu__empty");
            emptyState.textContent = "Aucune action disponible";
            this.htmlElement.appendChild(emptyState);
        } else {
            for (const [label, action] of entries) {
                const item = document.createElement("button");
                item.type = "button";
                item.classList.add("contextual-menu__item");
                item.textContent = label;
                item.addEventListener("click", () => {
                    this.htmlElement.style.display = "none";
                    action();
                });
                this.htmlElement.appendChild(item);
            }
        }

        this.htmlElement.style.display = "block";

        const canvasRect = this.canvas!.getBoundingClientRect();
        const menuRect = this.htmlElement.getBoundingClientRect();
        const left = Math.max(8, Math.min(canvasRect.left + position.x, window.innerWidth - menuRect.width - 8));
        const top = Math.max(8, Math.min(canvasRect.top + position.y, window.innerHeight - menuRect.height - 8));

        this.htmlElement.style.left = `${left}px`;
        this.htmlElement.style.top = `${top}px`;
    }
}
