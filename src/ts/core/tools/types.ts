import NotesRenderer from "../../rendering/notes-renderer";
import { TokenLayoutCalculator } from "../../rendering/layout-calculator";
import { Token } from "../tokenizer";
import { Vec2D } from "./utils";

export interface RenderConfig {
    drawSize: number;
    fontSize: number;
    tokenSpacing: number;
    lineSpacing: number;
    debug: boolean;
}

export interface TokenHandler {
    numericData: { [key: string]: number };
    anyTypeData: { [key: string]: any };

    Evaluate: (this: TokenLayoutCalculator, context: CanvasRenderingContext2D, token: Token, scale: number) => void;
    Render: (
        this: NotesRenderer,
        token: Token,
        context: CanvasRenderingContext2D,
        position: Vec2D,
        scale: number,
        additionalData: { [key: string]: any },
    ) => void;
}

export type TokenRenderer = (token: Token, context: CanvasRenderingContext2D, position: Vec2D, scale: number) => void;
