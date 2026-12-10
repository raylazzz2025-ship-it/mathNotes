import { Token } from "../core/tokenizer";
import type { TokenHandler } from "../core/tools/types";
import defaultRenderConfig from "../app/config";
import { Vec2D, Bounds } from "../core/tools/utils";
import { CanvasDrawer } from "./canvas-drawer";

const TOKENS: Record<string, TokenHandler> = {
    Text: {
        numericData: {},
        anyTypeData: {},
        Evaluate: function (context, token, scale) {
            context.textBaseline = "middle";
            context.font = `${defaultRenderConfig.fontSize * scale}px Arial`;
            let content = (token.content as string) || " ";

            const metrics = context.measureText(content);
            token.bounds.width = metrics.width;
            token.bounds.overBaseline = metrics.fontBoundingBoxAscent;
            token.bounds.underBaseline = metrics.fontBoundingBoxDescent;
        },
        Render: function (token, context, position, scale, additionalData = {}) {
            CanvasDrawer.DrawText(
                context,
                token.content as string,
                position,
                "#000000",
                defaultRenderConfig.fontSize * scale,
            );
        },
    },
    Variable: {
        numericData: { resizingFactor: 0.8, verticalOffset: 0.5 * defaultRenderConfig.drawSize },
        anyTypeData: {},
        Evaluate: function (context, token, scale) {
            const base = token.content[0] as Token;
            const name = token.content[1] as Token;

            this.EvaluateSingleTokenBounds(context, base, scale);
            this.EvaluateSingleTokenBounds(context, name, TOKENS.Variable.numericData.resizingFactor * scale);

            token.bounds = new Bounds(
                base.bounds.width + name.bounds.width,
                base.bounds.overBaseline,
                base.bounds.underBaseline +
                name.bounds.height -
                (name.bounds.height > 0 ? TOKENS.Variable.numericData.verticalOffset * scale : 0),
                0,
            );
        },
        Render: function RenderVariableToken(token, context, position, scale, additionalData = {}) {
            const base = token.content[0] as Token;
            const name = token.content[1] as Token;

            const basePosition = position.Copy();
            const namePosition = position.Add(
                new Vec2D(
                    base.bounds.width,
                    base.bounds.underBaseline +
                    name.bounds.overBaseline -
                    TOKENS.Variable.numericData.verticalOffset * scale,
                ),
            );

            this.RenderToken(base, context, basePosition, scale);
            this.RenderToken(name, context, namePosition, scale * TOKENS.Variable.numericData.resizingFactor);
        },
    },
    Exponent: {
        numericData: { resizingFactor: 0.8 },
        anyTypeData: {},
        Evaluate: function (context, token, scale) {
            const base = token.content[0] as Token;
            const exponent = token.content[1] as Token;

            this.EvaluateSingleTokenBounds(context, base, scale);
            this.EvaluateSingleTokenBounds(context, exponent, TOKENS.Exponent.numericData.resizingFactor * scale);

            token.bounds = new Bounds(
                base.bounds.width + exponent.bounds.width,
                exponent.bounds.height,
                base.bounds.underBaseline,
                0,
            );
        },
        Render: function RenderExponentToken(token, context, position, scale, additionalData = {}) {
            const base = token.content[0] as Token;
            const exponent = token.content[1] as Token;

            const basePosition = position.Copy();
            const exponentPosition = position.Add(new Vec2D(base.bounds.width, -exponent.bounds.underBaseline));

            this.RenderToken(base, context, basePosition, scale);
            this.RenderToken(exponent, context, exponentPosition, scale * TOKENS.Exponent.numericData.resizingFactor);
        },
    },
    Fraction: {
        numericData: {
            barWidthOffset: 0.3 * defaultRenderConfig.drawSize,
            lineWidthFactor: 0.05 * defaultRenderConfig.drawSize,
            padding: 0.15 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {},
        Evaluate: function (context, token, scale) {
            const numerator = token.content[0] as Token;
            const denominator = token.content[1] as Token;
            const barWidthOffset = TOKENS.Fraction.numericData.barWidthOffset * scale;

            this.EvaluateSingleTokenBounds(context, numerator, scale);
            this.EvaluateSingleTokenBounds(context, denominator, scale);

            const width = Math.max(numerator.bounds.width, denominator.bounds.width) + barWidthOffset;
            const overBaseline = numerator.bounds.height + TOKENS.Fraction.numericData.padding * scale;
            const underBaseline = denominator.bounds.height + TOKENS.Fraction.numericData.padding * scale;

            token.bounds = new Bounds(width, overBaseline, underBaseline, 0);
        },
        Render: function RenderFractionToken(token, context, position, scale, additionalData = {}) {
            const numerator = token.content[0] as Token;
            const denominator = token.content[1] as Token;

            const numeratorPosition = position.Add(
                new Vec2D(
                    (token.bounds.width - numerator.bounds.width) / 2,
                    -numerator.bounds.underBaseline - TOKENS.Fraction.numericData.padding * scale,
                ),
            );
            const denominatorPosition = position.Add(
                new Vec2D(
                    (token.bounds.width - denominator.bounds.width) / 2,
                    denominator.bounds.overBaseline + TOKENS.Fraction.numericData.padding * scale,
                ),
            );

            this.RenderToken(numerator, context, numeratorPosition, scale);
            this.RenderToken(denominator, context, denominatorPosition, scale);

            CanvasDrawer.DrawLine(
                context,
                position,
                position.Add(new Vec2D(token.bounds.width, 0)),
                "#000000",
                TOKENS.Fraction.numericData.lineWidthFactor * scale,
            );
        },
    },
    Expression: {
        numericData: {
            bracketWidthFactor: 0.3 * defaultRenderConfig.drawSize,
            bracketStrokeWidthFactor: 0.05 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {
            "bracketSymbol-)": "M 58 0 A 61 101 0 0 0 58 186 L 48 186 A 75 101 0 0 1 48 0",
            "bracketSymbol-]": "M 36 0 L 0 0 L 0 184 L 36 184",
            "originalSize-)": new Vec2D(57, 187),
            "originalSize-]": new Vec2D(37, 184),
        },
        Evaluate: function (context, token, scale) {
            const bounds = this.EvaluateTokenBounds(context, token.content as Token[], scale);

            if (token.tag === ")" || token.tag === "]") {
                bounds.width += TOKENS.Expression.numericData.bracketWidthFactor * scale * 2;
            }
            token.bounds = bounds;
        },
        Render: function (token, context, position, scale, additionalData = {}): void {
            let tokenPosition = position.Copy();

            if (token.tag === ")" || token.tag === "]") {
                tokenPosition.x += TOKENS.Expression.numericData.bracketWidthFactor * scale;
            }

            for (const subToken of token.content as Token[]) {
                this.RenderToken(subToken, context, tokenPosition, scale);
                tokenPosition.x += subToken.bounds.width + defaultRenderConfig.tokenSpacing * scale;
            }

            if (token.tag === ")") {
                const bracketSymbol = TOKENS.Expression.anyTypeData[`bracketSymbol-)`] as string;
                const originalSize = TOKENS.Expression.anyTypeData[`originalSize-)`] as Vec2D;
                const bracketSize = new Vec2D(
                    TOKENS.Expression.numericData.bracketWidthFactor * scale,
                    token.bounds.height,
                );

                CanvasDrawer.FillSVG(
                    context,
                    bracketSymbol,
                    originalSize,
                    position.Add(new Vec2D(0, -token.bounds.overBaseline)),
                    bracketSize,
                );
                CanvasDrawer.FillSVG(
                    context,
                    bracketSymbol,
                    originalSize,
                    position.Add(new Vec2D(token.bounds.width, -token.bounds.overBaseline)),
                    new Vec2D(-bracketSize.x, bracketSize.y),
                );
            } else if (token.tag === "]") {
                const bracketSymbol = TOKENS.Expression.anyTypeData[`bracketSymbol-]`] as string;
                const originalSize = TOKENS.Expression.anyTypeData[`originalSize-]`] as Vec2D;
                const bracketSize = new Vec2D(
                    TOKENS.Expression.numericData.bracketWidthFactor * scale,
                    token.bounds.height,
                );

                CanvasDrawer.DrawSVG(
                    context,
                    bracketSymbol,
                    originalSize,
                    position.Add(new Vec2D(0, -token.bounds.overBaseline)),
                    bracketSize,
                    "#000000",
                    TOKENS.Expression.numericData.bracketStrokeWidthFactor * scale,
                );
                CanvasDrawer.DrawSVG(
                    context,
                    bracketSymbol,
                    originalSize,
                    position.Add(new Vec2D(token.bounds.width, -token.bounds.overBaseline)),
                    new Vec2D(-bracketSize.x, bracketSize.y),
                    "#ff0000",
                    TOKENS.Expression.numericData.bracketStrokeWidthFactor * scale,
                );
            }
        },
    },
    SquareRoot: {
        numericData: {
            rootSymbolWidthFactor: 0.7 * defaultRenderConfig.drawSize,
            paddingTop: 0.15 * defaultRenderConfig.drawSize,
            lineWidthFactor: 0.05 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {},
        Evaluate: function (context: CanvasRenderingContext2D, token: Token, scale: number) {
            this.EvaluateSingleTokenBounds(context, token.content[0] as Token, scale);
            const rootContent = token.content[0] as Token;

            const rootSymbolWidth = TOKENS.SquareRoot.numericData.rootSymbolWidthFactor * scale;
            const width = rootSymbolWidth + rootContent.bounds.width;
            const overBaseline = rootContent.bounds.overBaseline + TOKENS.SquareRoot.numericData.paddingTop;
            const underBaseline = rootContent.bounds.underBaseline;

            token.bounds = new Bounds(width, overBaseline, underBaseline, 0);
        },
        Render: function RenderSquareRootToken(
            token: Token,
            context: CanvasRenderingContext2D,
            position: Vec2D,
            scale: number,
            additionalData = {},
        ) {
            const symbolPath = "M0 33 L7 27 L12.5 47 L13 47 L30 0 L32 0 L13 54 L11 54 L4.5 31 L0 33";
            const originalSize = new Vec2D(32, 54);
            const symbolSize = new Vec2D(
                TOKENS.SquareRoot.numericData.rootSymbolWidthFactor * scale,
                token.bounds.height,
            );

            const rootContent = token.content[0] as Token;
            const rootContentPosition = position.Add(new Vec2D(symbolSize.x, 0));

            CanvasDrawer.FillSVG(
                context,
                symbolPath,
                originalSize,
                position.Add(new Vec2D(0, -token.bounds.overBaseline)),
                symbolSize,
            );
            this.RenderToken(rootContent, context, rootContentPosition, scale);

            CanvasDrawer.DrawLine(
                context,
                position.Add(
                    new Vec2D(
                        symbolSize.x - TOKENS.SquareRoot.numericData.lineWidthFactor * scale,
                        -token.bounds.overBaseline,
                    ),
                ),
                position.Add(new Vec2D(token.bounds.width, -token.bounds.overBaseline)),
                "#000000",
                TOKENS.SquareRoot.numericData.lineWidthFactor * scale,
            );
        },
    },
    Sum: {
        numericData: {},
        anyTypeData: {
            iconPath:
                "M 0 0 L 100 0 L 105 20 Q 90 5 18 5 L 57 79 L 10 155 Q 90 155 105 140 L 100 160 L 0 160 L 45 84 L 0 0",
            originalSize: new Vec2D(105, 160),
            iconSize: new Vec2D(1.25 * defaultRenderConfig.drawSize, 1.7 * defaultRenderConfig.drawSize),
            resizingFactor: 0.8,
        },
        Evaluate: function (context: CanvasRenderingContext2D, token: Token, scale: number) {
            const resizedScale = scale * TOKENS.Sum.anyTypeData.resizingFactor;
            this.EvaluateSingleTokenBounds(context, token.content[0] as Token, resizedScale);
            this.EvaluateSingleTokenBounds(context, token.content[1] as Token, resizedScale);
            this.EvaluateSingleTokenBounds(context, token.content[2] as Token, scale);

            const start = token.content[0] as Token;
            const stop = token.content[1] as Token;
            const content = token.content[2] as Token;

            const sumSymbolSize = TOKENS.Sum.anyTypeData.iconSize.Multiply(scale);
            const leftPartWidth = Math.max(sumSymbolSize.x, stop.bounds.width, start.bounds.width);

            const width = leftPartWidth + content.bounds.width + defaultRenderConfig.tokenSpacing;

            const overBaseline = Math.max(
                sumSymbolSize.y / 2 + stop.bounds.height + defaultRenderConfig.tokenSpacing / 2,
                content.bounds.overBaseline,
            );
            const underBaseline = Math.max(
                sumSymbolSize.y / 2 + start.bounds.height + defaultRenderConfig.tokenSpacing / 2,
                content.bounds.underBaseline,
            );

            token.bounds = new Bounds(width, overBaseline, underBaseline, 0);
        },
        Render: function (token, context, position, scale, additionalData = {}): void {
            const start = token.content[0] as Token;
            const stop = token.content[1] as Token;
            const content = token.content[2] as Token;

            const sumSymbolSize = TOKENS.Sum.anyTypeData.iconSize.Multiply(scale);
            const leftPartWidth = Math.max(sumSymbolSize.x, stop.bounds.width, start.bounds.width);

            const sumSymbolPosition = position.Add(
                new Vec2D((leftPartWidth - sumSymbolSize.x) / 2, -sumSymbolSize.y / 2),
            );
            const startPosition = position.Add(
                new Vec2D(
                    (leftPartWidth - start.bounds.width) / 2,
                    sumSymbolSize.y / 2 + start.bounds.overBaseline + defaultRenderConfig.tokenSpacing / 2,
                ),
            );

            const stopPosition = position.Add(
                new Vec2D(
                    (leftPartWidth - stop.bounds.width) / 2,
                    -sumSymbolSize.y / 2 - stop.bounds.underBaseline - defaultRenderConfig.tokenSpacing / 2,
                ),
            );
            const contentPosition = position.Add(new Vec2D(leftPartWidth + defaultRenderConfig.tokenSpacing, 0));

            CanvasDrawer.FillSVG(
                context,
                TOKENS.Sum.anyTypeData.iconPath,
                TOKENS.Sum.anyTypeData.originalSize,
                sumSymbolPosition,
                sumSymbolSize,
            );

            const resizedScale = scale * TOKENS.Sum.anyTypeData.resizingFactor;
            this.RenderToken(start, context, startPosition, resizedScale);
            this.RenderToken(stop, context, stopPosition, resizedScale);
            this.RenderToken(content, context, contentPosition, scale);
        },
    },
    Integral: {
        numericData: {},
        anyTypeData: {
            iconPath:
                "M127 0C121 0 95 3 89 39L65 189 48 330C44 359 35 362 30 362 25 362 19 359 19 356 29 356 37 347 37 336 37 324 27 317 17 317 7 317 0 325 0 336 0 345 4 378 30 378 36 378 62 375 68 339L92 189 109 48C113 19 122 16 127 16 132 16 138 19 138 22 128 22 120 31 120 42 120 54 130 61 140 61 150 61 157 53 157 42 157 33 153 0 127 0Z",
            originalSize: new Vec2D(157, 378),
            iconSize: new Vec2D(0.8 * defaultRenderConfig.drawSize, 1.9 * defaultRenderConfig.drawSize),
            resizingFactor: 0.8,
            verticalOffset: 0.24 * defaultRenderConfig.drawSize,
        },
        Evaluate: function (context: CanvasRenderingContext2D, token: Token, scale: number) {
            const resizedScale = scale * TOKENS.Integral.anyTypeData.resizingFactor;
            this.EvaluateSingleTokenBounds(context, token.content[0] as Token, resizedScale);
            this.EvaluateSingleTokenBounds(context, token.content[1] as Token, resizedScale);
            this.EvaluateSingleTokenBounds(context, token.content[2] as Token, scale);

            const start = token.content[0] as Token;
            const stop = token.content[1] as Token;
            const content = token.content[2] as Token;

            const sumSymbolSize = TOKENS.Integral.anyTypeData.iconSize.Multiply(scale);
            const leftPartWidth = sumSymbolSize.x + Math.max(stop.bounds.width, start.bounds.width);
            const rightPartWidth =
                content.bounds.width + (content.bounds.width > 0 ? defaultRenderConfig.tokenSpacing : 0);

            const width = leftPartWidth + rightPartWidth;
            const overBaseline = Math.max(
                sumSymbolSize.y / 2,
                sumSymbolSize.y / 2 + stop.bounds.height - TOKENS.Integral.anyTypeData.verticalOffset,
                content.bounds.overBaseline,
            );
            const underBaseline = Math.max(
                sumSymbolSize.y / 2,
                sumSymbolSize.y / 2 + start.bounds.height - TOKENS.Integral.anyTypeData.verticalOffset,
                content.bounds.underBaseline,
            );

            token.bounds = new Bounds(width, overBaseline, underBaseline, 0);
        },
        Render: function (token, context, position, scale, additionalData = {}): void {
            const start = token.content[0] as Token;
            const stop = token.content[1] as Token;
            const content = token.content[2] as Token;

            const sumSymbolSize = TOKENS.Integral.anyTypeData.iconSize.Multiply(scale);
            const leftPartWidth = sumSymbolSize.x + Math.max(stop.bounds.width, start.bounds.width);

            const sumSymbolPosition = position.Add(new Vec2D(0, -sumSymbolSize.y / 2));
            const startPosition = position.Add(
                new Vec2D(
                    sumSymbolSize.x,
                    sumSymbolSize.y / 2 + start.bounds.overBaseline - TOKENS.Integral.anyTypeData.verticalOffset,
                ),
            );
            const stopPosition = position.Add(
                new Vec2D(
                    sumSymbolSize.x,
                    -sumSymbolSize.y / 2 - stop.bounds.underBaseline + TOKENS.Integral.anyTypeData.verticalOffset,
                ),
            );
            const contentPosition = position.Add(new Vec2D(leftPartWidth + defaultRenderConfig.tokenSpacing, 0));

            CanvasDrawer.FillSVG(
                context,
                TOKENS.Integral.anyTypeData.iconPath,
                TOKENS.Integral.anyTypeData.originalSize,
                sumSymbolPosition,
                sumSymbolSize,
            );

            const resizedScale = scale * TOKENS.Integral.anyTypeData.resizingFactor;
            this.RenderToken(start, context, startPosition, resizedScale);
            this.RenderToken(stop, context, stopPosition, resizedScale);
            this.RenderToken(content, context, contentPosition, scale);
        },
    },
    Empty: {
        numericData: {
            lineWidthFactor: 0.05 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {},
        Evaluate: function (context, token, scale) {
            token.bounds = new Bounds(0, 0, 0, 0);
        },
        Render: function (token, context, position, scale, additionalData = {}): void {
            // CanvasDrawer.DrawDashedRect(
            //     context,
            //     position.Add(new Vec2D(0, -token.bounds.overBaseline + 2 * scale)),
            //     new Vec2D(token.bounds.width, token.bounds.height - 4 * scale),
            //     "#7e7e7e",
            //     TOKENS.Empty.numericData.lineWidthFactor * scale,
            //     [5 * scale, 5 * scale],
            // );
        },
    },
    Product: {
        numericData: {
            lineWidthFactor: 0.065 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {
            originalSize: new Vec2D(36, 36),
            iconSize: new Vec2D(0.4 * defaultRenderConfig.drawSize, 0.4 * defaultRenderConfig.drawSize),
        },
        Evaluate: function (context: CanvasRenderingContext2D, token: Token, scale: number) {
            const left = token.content[0] as Token;
            const right = token.content[1] as Token;
            const iconWidth = TOKENS.Product.anyTypeData.iconSize.x * scale;
            const iconHeight = TOKENS.Product.anyTypeData.iconSize.y * scale;

            this.EvaluateSingleTokenBounds(context, left, scale);
            this.EvaluateSingleTokenBounds(context, right, scale);

            const width = left.bounds.width + right.bounds.width + iconWidth + defaultRenderConfig.tokenSpacing * 2;
            const overBaseline = Math.max(left.bounds.overBaseline, right.bounds.overBaseline, iconHeight / 2);
            const underBaseline = Math.max(left.bounds.underBaseline, right.bounds.underBaseline, iconHeight / 2);

            token.bounds = new Bounds(width, overBaseline, underBaseline, 0);
        },
        Render: function (
            token: Token,
            context: CanvasRenderingContext2D,
            position: Vec2D,
            scale: number,
            additionalData = {},
        ): void {
            const originalSize = TOKENS.Product.anyTypeData.originalSize as Vec2D;
            const size = (TOKENS.Product.anyTypeData.iconSize as Vec2D).Multiply(scale);

            const left = token.content[0] as Token;
            const right = token.content[1] as Token;

            CanvasDrawer.DrawSVG(
                context,
                additionalData.iconPath,
                originalSize,
                position.Add(new Vec2D(left.bounds.width + defaultRenderConfig.tokenSpacing, -size.y / 2)),
                size,
                "#000000",
                TOKENS.Product.numericData.lineWidthFactor * scale,
            );

            this.RenderToken(left, context, position.Add(new Vec2D(0, 0)), scale);
            this.RenderToken(
                right,
                context,
                position.Add(new Vec2D(left.bounds.width + size.x + defaultRenderConfig.tokenSpacing * 2, 0)),
                scale,
            );
        },
    },
    PlusMinus: {
        numericData: {
            lineWidthFactor: 0.065 * defaultRenderConfig.drawSize,
        },
        anyTypeData: {
            originalSize: new Vec2D(36, 36),
            iconSize: new Vec2D(0.4 * defaultRenderConfig.drawSize, 0.4 * defaultRenderConfig.drawSize),
        },
        Evaluate: function (context: CanvasRenderingContext2D, token: Token, scale: number) {
            const iconWidth = TOKENS.Product.anyTypeData.iconSize.x * scale;
            const iconHeight = TOKENS.Product.anyTypeData.iconSize.y * scale;
            token.bounds = new Bounds(iconWidth, iconHeight / 2, iconHeight / 2, 0);
        },
        Render: function (
            token: Token,
            context: CanvasRenderingContext2D,
            position: Vec2D,
            scale: number,
            additionalData = {},
        ): void {
            const originalSize = TOKENS.Product.anyTypeData.originalSize as Vec2D;
            const size = (TOKENS.Product.anyTypeData.iconSize as Vec2D).Multiply(scale);

            CanvasDrawer.DrawSVG(
                context,
                additionalData.iconPath,
                originalSize,
                position.Add(new Vec2D(0, -size.y / 2)),
                size,
                "#000000",
                TOKENS.Product.numericData.lineWidthFactor * scale,
            );
        },
    },
};

export default TOKENS;
