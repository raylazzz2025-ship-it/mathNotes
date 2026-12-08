import { Vec2D } from "./utils";

export type MouseEventType = "mousedown" | "mouseup" | "mousemove";

export default class MouseHandler {
    static getMousePosition(event: MouseEvent, canvas: HTMLCanvasElement): Vec2D {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        return new Vec2D(x, y);
    }

    private readonly canvas: HTMLCanvasElement;
    private mouseCallbackRegistry: { [eventType: string]: ((position: Vec2D, event: MouseEvent) => void)[] } = {
        mousedown: [],
        mouseup: [],
        mousemove: [],
    };
    public position: Vec2D = new Vec2D(0, 0);

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.initializeEventListeners();
    }

    addMouseEventListener(eventType: MouseEventType, callback: (position: Vec2D, event: MouseEvent) => void): void {
        if (!this.mouseCallbackRegistry[eventType]) {
            throw new Error(`Unsupported mouse event type: ${eventType}`);
        }
        this.mouseCallbackRegistry[eventType].push(callback);
    }

    private handleMouseEvent(event: MouseEvent, eventType: MouseEventType): void {
        const position = MouseHandler.getMousePosition(event, this.canvas);
        this.position = position;

        const callbacks = this.mouseCallbackRegistry[eventType];
        for (const callback of callbacks) {
            callback(position, event);
        }
    }

    private initializeEventListeners(): void {
        this.canvas.addEventListener("mousedown", (event) => this.handleMouseEvent(event, "mousedown"));
        this.canvas.addEventListener("mouseup", (event) => this.handleMouseEvent(event, "mouseup"));
        this.canvas.addEventListener("mousemove", (event) => this.handleMouseEvent(event, "mousemove"));
    }
}
