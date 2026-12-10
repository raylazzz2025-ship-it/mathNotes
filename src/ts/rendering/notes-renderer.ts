import TOKENS from "./token-handlers";
import { TokenLayoutCalculator } from "./layout-calculator";

import defaultRenderConfig from "../app/config";

import type { TokenRenderer } from "../core/tools/types";
import { Vec2D, Bounds } from "../core/tools/utils";
import Tokenizer, { Token } from "../core/tokenizer";

export default class NotesRenderer {
    private readonly tokenRenderers: Record<string, TokenRenderer> = {
        word: (token, context, position, scale) => TOKENS.Text.Render.bind(this)(token, context, position, scale, {}),
        operator: (token, context, position, scale) =>
            TOKENS.Text.Render.bind(this)(token, context, position, scale, {}),
        variable: (token, context, position, scale) =>
            TOKENS.Variable.Render.bind(this)(token, context, position, scale, {}),
        exponent: (token, context, position, scale) =>
            TOKENS.Exponent.Render.bind(this)(token, context, position, scale, {}),
        expression: (token, context, position, scale) =>
            TOKENS.Expression.Render.bind(this)(token, context, position, scale, {}),
        fraction: (token, context, position, scale) =>
            TOKENS.Fraction.Render.bind(this)(token, context, position, scale, {}),
        square_root: (token, context, position, scale) =>
            TOKENS.SquareRoot.Render.bind(this)(token, context, position, scale, {}),
        sum: (token, context, position, scale) => TOKENS.Sum.Render.bind(this)(token, context, position, scale, {}),
        integral: (token, context, position, scale) =>
            TOKENS.Integral.Render.bind(this)(token, context, position, scale, {}),
        plus_minus: (token, context, position, scale) =>
            TOKENS.PlusMinus.Render.bind(this)(token, context, position, scale, {
                iconPath: "M 0 18 L 36 18 M 18 0 L 18 36 M 0 36 L 36 36",
            }),
        empty: (token, context, position, scale) => TOKENS.Empty.Render.bind(this)(token, context, position, scale, {}),
        product: (token, context, position, scale) =>
            TOKENS.Product.Render.bind(this)(token, context, position, scale, {
                iconPath: "M 36 0 L 0 36 M 0 0 L 36 36",
            }),
    };

    private canvas: HTMLCanvasElement | null = null;
    private context: CanvasRenderingContext2D | null = null;

    public layoutCalculator: TokenLayoutCalculator;
    public tokenizer: Tokenizer = new Tokenizer();

    constructor() {
        this.layoutCalculator = new TokenLayoutCalculator();
    }

    Initialize(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
        this.canvas = canvas;
        this.context = context;
    }

    public RenderToken(token: Token, context: CanvasRenderingContext2D, position: Vec2D, scale: number = 1): void {
        if (!this.tokenRenderers[token.type]) {
            console.warn(`No renderer found for token type: ${token.type}`);
        } else {
            this.tokenRenderers[token.type]!(token, context, position, scale);
        }

        if (!defaultRenderConfig.debug) return;

        context.strokeStyle = "#FF0000";
        context.strokeRect(position.x, position.y - token.bounds.overBaseline, token.bounds.width, token.bounds.height);
        context.strokeStyle = "#00FF00";
        context.beginPath();
        context.moveTo(position.x, position.y);
        context.lineTo(position.x + token.bounds.width, position.y);
        context.stroke();
    }

    public RenderLine(
        lineTokens: Token[],
        context: CanvasRenderingContext2D,
        lineBounds: Bounds,
        position: Vec2D = new Vec2D(0, 0),
        scale: number = 1,
    ): void {
        let tokenPosition = new Vec2D(position.x, position.y + lineBounds.baseLine);

        for (const token of lineTokens) {
            this.RenderToken(token, context, tokenPosition, scale);

            tokenPosition.x += token.bounds.width + defaultRenderConfig.tokenSpacing * scale;
        }
    }

    Render(content: string, scale: number = 1): void {
        const lines = this.tokenizer.Tokenize(content);

        this.context!.clearRect(0, 0, this.canvas!.width, this.canvas!.height);

        let lineBounds: Bounds[] = [];
        let linePosition = new Vec2D(0, 0);

        for (const lineTokens of lines) {
            lineBounds.push(this.layoutCalculator.EvaluateTokenBounds(this.context!, lineTokens, scale));
        }

        for (let i = 0; i < lines.length; i++) {
            const lineTokens = lines[i];

            lineBounds[i].baseLine = linePosition.y + lineBounds[i].overBaseline;
            this.RenderLine(lineTokens, this.context!, lineBounds[i], new Vec2D(0, 0), scale);

            linePosition.y += lineBounds[i].height + defaultRenderConfig.lineSpacing * scale;
        }

    }
}
