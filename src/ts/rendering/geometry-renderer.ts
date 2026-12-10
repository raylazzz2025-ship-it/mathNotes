import type KeyboardHandler from "../core/tools/keyboard";
import type MouseHandler from "../core/tools/mouse";

import NotesRenderer from "../rendering/notes-renderer";

import { Bounds, Vec2D } from "../core/tools/utils";
import CanvasContextualMenu from "./canvas-contextual-menu";
import type { Token } from "../core/tokenizer";

export abstract class GeometricObject {
    public id: string;

    constructor() {
        this.id = Math.random().toString(36).substring(2, 9);
    }

    abstract Render(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void;
}

export class Tag extends GeometricObject {
    static registry: Set<Tag> = new Set();

    public text: string;
    public position: Vec2D;

    public tokenizedTag: Token[] | null = null;
    public tagBounds: Bounds | null = null;

    constructor(text: string, position: Vec2D) {
        super();

        this.text = text;
        this.position = position;
    }

    Initialize(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D): void {
        this.tokenizedTag = notesRenderer.tokenizer.Tokenize(this.text)[0];
        this.tagBounds = notesRenderer.layoutCalculator.EvaluateTokenBounds(context, this.tokenizedTag);

        console.log(this.tagBounds);
    }

    override Render(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
        if (!this.tokenizedTag || !this.tagBounds) return;
        notesRenderer.RenderLine(this.tokenizedTag, context, this.tagBounds, this.position, 1);

        if (hovered) {
            context.beginPath();
            context.rect(
                this.position.x,
                this.position.y - this.tagBounds.overBaseline,
                this.tagBounds.width,
                this.tagBounds.height,
            );
            context.strokeStyle = "#0000FF";
            context.lineWidth = 1;
            context.stroke();
        }

    }
}

export class Angle extends GeometricObject {
    static registry: Set<Angle> = new Set();

    public point: Point;
    public lineA: Line;
    public lineB: Line;
    public tag: Tag | null = null;

    constructor(point: Point, lineA: Line, lineB: Line, tag: Tag | null = null) {
        super();

        this.point = point;
        this.lineA = lineA;
        this.lineB = lineB;
    }

    override Render(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
        const otherPointA = this.lineA.pointA === this.point ? this.lineA.pointB : this.lineA.pointA;
        const otherPointB = this.lineB.pointA === this.point ? this.lineB.pointB : this.lineB.pointA;
        const angleA = Math.atan2(otherPointA.position.y - this.point.position.y, otherPointA.position.x - this.point.position.x);
        const angleB = Math.atan2(otherPointB.position.y - this.point.position.y, otherPointB.position.x - this.point.position.x);
        const angleDifference = (angleB - angleA + 2 * Math.PI) % (2 * Math.PI);
        const startAngle = angleDifference <= Math.PI ? angleA : angleB;
        const endAngle = startAngle + (angleDifference <= Math.PI ? angleDifference : 2 * Math.PI - angleDifference);

        context.beginPath();
        context.arc(this.point.position.x, this.point.position.y, 20, startAngle, endAngle);
        context.strokeStyle = "#000000";
        context.lineWidth = 2;
        context.stroke();
    }
}

export class Point extends GeometricObject {
    static readonly radius: number = 3;
    static registry: Set<Point> = new Set();

    public position: Vec2D;
    public links: Set<Line> = new Set();
    public angles: Set<Angle> = new Set();

    constructor(position: Vec2D) {
        super();

        this.position = position;
    }

    override Render(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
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

    override Render(notesRenderer: NotesRenderer, context: CanvasRenderingContext2D, hovered: boolean, selected: boolean): void {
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
    private notesRenderer: NotesRenderer;
    private mouseHandler: MouseHandler | null = null;
    private keyboardHandler: KeyboardHandler | null = null;

    private contextualMenu: CanvasContextualMenu;

    private canvas: HTMLCanvasElement | null = null;
    private context: CanvasRenderingContext2D | null = null;

    private mode: EditingMode = "select";

    private draggedPoint: Point | null = null;
    private draggedTag: Tag | null = null;
    private dragOffset: Vec2D = Vec2D.Zero();
    private selectedPoints: Set<Point> = new Set();

    constructor(notesRenderer: NotesRenderer) {
        this.notesRenderer = notesRenderer;

        this.contextualMenu = new CanvasContextualMenu();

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

    AddTag(text: string, position: Vec2D): Tag {
        const tag = new Tag(text, position);
        tag.Initialize(this.notesRenderer, this.context!);
        Tag.registry.add(tag);

        return tag;
    }

    addAngle(point: Point, lineA: Line, lineB: Line, tag: Tag | null = null): Angle | null {
        if (!point.links.has(lineA) || !point.links.has(lineB)) return null;

        const angle = new Angle(point, lineA, lineB, tag);

        Angle.registry.add(angle);

        point.angles.add(angle);

        return angle;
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

    GetTagOnMousePosition(mousePosition: Vec2D): Tag | null {
        const tags = Array.from(Tag.registry);
        for (let i = tags.length - 1; i >= 0; i--) {
            const tag = tags[i];
            if (tag.tagBounds && Vec2D.InBounds(mousePosition, tag.tagBounds, tag.position)) return tag;
        }
        return null;
    }

    Initialize(mouseHandler: MouseHandler, keyboardHandler: KeyboardHandler, canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
        this.contextualMenu.Initialize(canvas);
        this.mouseHandler = mouseHandler;
        this.keyboardHandler = keyboardHandler;

        this.canvas = canvas;
        this.context = context;

        this.notesRenderer.Initialize(canvas, context);

        this.mouseHandler.addMouseEventListener("mousedown", (position: Vec2D, event: MouseEvent) => {
            const tag = this.GetTagOnMousePosition(position);
            const point = tag ? null : this.GetPointOnMousePosition(position);

            if (event.button === 0 && (!this.keyboardHandler?.isKeyPressed("Shift") || !point)) {
                this.selectedPoints.clear();
            }

            if (point) {
                if (event.button === 0) {
                    this.draggedPoint = point;
                    this.dragOffset = position.Substract(point.position);
                }

                this.selectedPoints.add(point);
            } else if (tag && event.button === 0) {
                this.draggedTag = tag;
                this.dragOffset = position.Substract(tag.position);
            }

            if (event.button === 2) {
                let options: { [key: string]: () => void } = {};

                if (tag) {
                    options[`Renommer le tag "${tag.text}"`] = () => {
                        const newText = prompt("Nouveau nom du tag :", tag.text);
                        if (newText !== null) {
                            tag.text = newText;
                            tag.Initialize(this.notesRenderer, this.context!);
                        }
                    };
                }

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

                if (this.selectedPoints.size === 1) {
                    const point = Array.from(this.selectedPoints)[0];

                    if (point.links.size === 2) {
                        options["Ajouter un angle"] = () => {
                            const lines = Array.from(point.links);
                            this.addAngle(point, lines[0], lines[1]);
                        };
                    }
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
                this.draggedPoint.position = position.Substract(this.dragOffset);
            } else if (this.draggedTag) {
                this.draggedTag.position = position.Substract(this.dragOffset);
            }
        });

        this.mouseHandler.addMouseEventListener("mouseup", (position: Vec2D, event: MouseEvent) => {
            this.draggedPoint = null;
            this.draggedTag = null;
        });


        this.AddPoint(new Vec2D(50, 50));
        this.AddPoint(new Vec2D(200, 100));
        this.AddPoint(new Vec2D(100, 200));

        this.addLine(Array.from(Point.registry)[0], Array.from(Point.registry)[1]);
        this.addLine(Array.from(Point.registry)[1], Array.from(Point.registry)[2]);
        this.addLine(Array.from(Point.registry)[2], Array.from(Point.registry)[0]);

        this.addAngle(Array.from(Point.registry)[0], Array.from(Line.registry)[0], Array.from(Line.registry)[2], this.AddTag("Delta", new Vec2D(50, 50)));
    }

    Render(context: CanvasRenderingContext2D): void {
        for (const point of Point.registry) {
            const dist = Vec2D.Distance(point.position, this.mouseHandler!.position);
            const hovered = dist < Point.radius * 2.5;
            const selected = this.selectedPoints.has(point);

            point.Render(this.notesRenderer, context, hovered, selected);
        }

        for (const line of Line.registry) {
            line.Render(this.notesRenderer, context, false, false);
        }

        for (const angle of Angle.registry) {
            angle.Render(this.notesRenderer, context, false, false);
        }

        for (const tag of Tag.registry) {
            const hovered = Vec2D.InBounds(this.mouseHandler!.position, tag.tagBounds!, tag.position);
            tag.Render(this.notesRenderer, context, hovered, false);
        }
    }
}
