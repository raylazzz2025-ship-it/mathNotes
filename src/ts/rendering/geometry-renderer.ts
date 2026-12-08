import type KeyboardHandler from "../core/tools/keyboard";
import type MouseHandler from "../core/tools/mouse";

import { Vec2D } from "../core/tools/utils";
import CanvasContextualMenu from "./canvas-contextual-menu";

export abstract class GeometricObject {
    public id: string;

    constructor() {
        this.id = Math.random().toString(36).substring(2, 9);
    }

    abstract Render(context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void;
}

export class Point extends GeometricObject {
    static readonly radius: number = 3;
    static registry: Set<Point> = new Set();

    public position: Vec2D;
    public links: Set<Line> = new Set();

    constructor(position: Vec2D) {
        super();

        this.position = position;
    }

    override Render(context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
        const drawColor = selected ? "#0004ff" : "#ff0000";

        if (hovered || selected) {
            context.beginPath();
            context.arc(this.position.x, this.position.y, Point.radius * 2.5, 0, 2 * Math.PI);
            context.fillStyle = drawColor + "50";
            context.fill();
        }

        context.beginPath();
        context.arc(this.position.x, this.position.y, Point.radius, 0, 2 * Math.PI);
        context.fillStyle = drawColor;
        context.fill();
    }
}

export class Line extends GeometricObject {
    static readonly width: number = 2;
    static registry: Set<Line> = new Set();

    public pointA: Point;
    public pointB: Point;

    constructor(pointA: Point, pointB: Point) {
        super();

        this.pointA = pointA;
        this.pointB = pointB;
    }

    override Render(context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
        context.beginPath();
        context.moveTo(this.pointA.position.x, this.pointA.position.y);
        context.lineTo(this.pointB.position.x, this.pointB.position.y);
        context.strokeStyle = "#000000";
        context.lineWidth = Line.width;
        context.stroke();
    }
}

export type EditingMode = "select" | "line";

export default class GeometryRenderer {
    private mouseHandler: MouseHandler | null = null;
    private keyboardHandler: KeyboardHandler | null = null;

    private contextualMenu: CanvasContextualMenu;
    private canvas: HTMLCanvasElement | null = null;
    private mode: EditingMode = "select";

    private draggedPoint: Point | null = null;
    private selectedPoints: Set<Point> = new Set();

    constructor() {
        this.contextualMenu = new CanvasContextualMenu();

        this.AddPoint(new Vec2D(50, 50));
        this.AddPoint(new Vec2D(200, 100));
    }

    AddPoint(position: Vec2D): Point {
        const point = new Point(position);
        Point.registry.add(point);

        return point;
    }

    addLine(pointA: Point, pointB: Point): Line | null {
        if (pointA === pointB) return null;
        for (const line of pointA.links) {
            if (line.pointA === pointB || line.pointB === pointB) return null;
        }

        const line = new Line(pointA, pointB);

        Line.registry.add(line);
        pointA.links.add(line);
        pointB.links.add(line);

        return line;
    }

    GetPointOnMousePosition(mousePosition: Vec2D): Point | null {
        for (const point of Point.registry) {
            const distance = Math.sqrt(
                (point.position.x - mousePosition.x) ** 2 + (point.position.y - mousePosition.y) ** 2,
            );
            if (distance < Point.radius * 2.5) return point;
        }
        return null;
    }

    Initialize(mouseHandler: MouseHandler, keyboardHandler: KeyboardHandler, canvas: HTMLCanvasElement): void {
        this.contextualMenu.Initialize(canvas);
        this.mouseHandler = mouseHandler;
        this.keyboardHandler = keyboardHandler;
        this.canvas = canvas;

        this.mouseHandler.addMouseEventListener("mousedown", (position: Vec2D, event: MouseEvent) => {
            const point = this.GetPointOnMousePosition(position);

            if (event.button === 0 && (!this.keyboardHandler?.isKeyPressed("Shift") || !point)) {
                this.selectedPoints.clear();
            }

            if (point) {
                this.draggedPoint = point;

                this.selectedPoints.add(point);
            }

            if (event.button === 2) {
                let options: { [key: string]: () => void } = {};

                if (this.selectedPoints.size > 0) {
                    options[`Supprimer le(s) point(s)`] = () => {
                        for (const point of this.selectedPoints) {
                            for (const line of point.links) {
                                Line.registry.delete(line);
                            }

                            Point.registry.delete(point);
                        }
                    };
                    options[`Supprimer le(s) lien(s)`] = () => {
                        for (const point of this.selectedPoints) {
                            for (const line of point.links) {
                                Line.registry.delete(line);
                            }
                            point.links.clear();
                        }
                    };
                } else {
                    options["Ajouter un point"] = () => {
                        this.AddPoint(position);
                    };
                }

                if (this.selectedPoints.size >= 2) {
                    options["Relier les points"] = () => {
                        const selectedPointsArray = Array.from(this.selectedPoints);
                        for (let i = 0; i < selectedPointsArray.length; i++) {
                            for (let j = i + 1; j < selectedPointsArray.length; j++) {
                                const pointA = selectedPointsArray[i];
                                const pointB = selectedPointsArray[j];
                                this.addLine(pointA, pointB);
                            }
                        }
                    };
                }

                this.contextualMenu.Open(position, options);
            }
        });

        this.mouseHandler.addMouseEventListener("mousemove", (position: Vec2D, event: MouseEvent) => {
            if (this.draggedPoint) {
                this.draggedPoint.position = position;
            }
        });

        this.mouseHandler.addMouseEventListener("mouseup", (position: Vec2D, event: MouseEvent) => {
            this.draggedPoint = null;
        });
    }

    Render(context: CanvasRenderingContext2D): void {
        for (const point of Point.registry) {
            const dist = Vec2D.Distance(point.position, this.mouseHandler!.position);
            const hovered = dist < Point.radius * 2.5;
            const selected = this.selectedPoints.has(point);

            point.Render(context, hovered, selected);
        }

        for (const line of Line.registry) {
            line.Render(context, false, false);
        }
    }
}
