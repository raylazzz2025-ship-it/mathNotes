import type { RenderConfig } from "../core/tools/types";

const defaultRenderConfig: RenderConfig = {
    drawSize: 24,
    fontSize: 20,
    tokenSpacing: 4,
    lineSpacing: 10,
    debug: false,
};

defaultRenderConfig.tokenSpacing *= defaultRenderConfig.fontSize / 24;
defaultRenderConfig.lineSpacing *= defaultRenderConfig.fontSize / 24;

export default defaultRenderConfig;
