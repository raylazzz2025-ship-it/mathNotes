import Editor from "./app/editor";

import Tokenizer from "./core/tokenizer";
import MouseHandler from "./core/tools/mouse";
import KeyboardHandler from "./core/tools/keyboard";
import { Token } from "./core/tokenizer";

import GeometryRenderer from "./rendering/geometry-renderer";
import NotesRenderer from "./rendering/notes-renderer";

class App {
    private editor: Editor;
    private tokenizer: Tokenizer;

    private notesRenderer: NotesRenderer;
    private geometryRenderer: GeometryRenderer;
    private mouseHandler: MouseHandler | null = null;
    private keyboardHandler: KeyboardHandler = new KeyboardHandler();

    private noteDocumentElement: HTMLElement | null = null;
    private noteCanvas: HTMLCanvasElement | null = null;
    private noteContext: CanvasRenderingContext2D | null = null;

    private tokenizedContent: Token[][] = [];

    constructor() {
        this.editor = new Editor((content) => this.HandleEditorChange(content));
        this.tokenizer = new Tokenizer();
        this.notesRenderer = new NotesRenderer();
        this.geometryRenderer = new GeometryRenderer();
    }

    ResizeCanvas() {
        if (this.noteCanvas == null) return;
        this.noteCanvas.width = this.noteDocumentElement?.clientWidth! - 1;
        this.noteCanvas.height = this.noteDocumentElement?.clientHeight! - 1;
        this.noteContext!.textBaseline = "middle";
    }

    async Initialize() {
        this.noteDocumentElement = document.querySelector(".note-document");
        this.noteCanvas = document.querySelector("#note-canvas");
        this.noteContext = this.noteCanvas?.getContext("2d") || null;

        await document.fonts.load(`24px Arial`);

        this.mouseHandler = new MouseHandler(this.noteCanvas!);
        this.geometryRenderer.Initialize(this.mouseHandler, this.keyboardHandler, this.noteCanvas!);

        this.ResizeCanvas();
        window.addEventListener("resize", this.ResizeCanvas.bind(this));

        this.notesRenderer.Initialize(this.noteCanvas!, this.noteContext!);
        this.editor.Initialize();

        this.loop();
    }

    private Render(): void {
        this.notesRenderer.Render(this.tokenizedContent);
        this.geometryRenderer.Render(this.noteContext!);
    }

    private HandleEditorChange(content: string): void {
        this.tokenizedContent = this.tokenizer.Tokenize(content);
    }

    private loop(): void {
        this.Render();
        requestAnimationFrame(this.loop.bind(this));
    }
}

const app = new App();
app.Initialize();
