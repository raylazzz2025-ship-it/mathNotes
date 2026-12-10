import Editor from "./app/editor";

import MouseHandler from "./core/tools/mouse";
import KeyboardHandler from "./core/tools/keyboard";

import GeometryRenderer from "./rendering/geometry-renderer";
import NotesRenderer from "./rendering/notes-renderer";

class App {
    private editor: Editor;

    private notesRenderer: NotesRenderer;
    private geometryRenderer: GeometryRenderer;
    private mouseHandler: MouseHandler | null = null;
    private keyboardHandler: KeyboardHandler = new KeyboardHandler();

    private noteDocumentElement: HTMLElement | null = null;
    private noteCanvas: HTMLCanvasElement | null = null;
    private noteContext: CanvasRenderingContext2D | null = null;

    private content: string = "";
    private modified: boolean = false;

    constructor() {
        this.editor = new Editor((content) => this.HandleEditorChange(content));
        this.notesRenderer = new NotesRenderer();
        this.geometryRenderer = new GeometryRenderer(this.notesRenderer);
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

        this.notesRenderer.Initialize(this.noteCanvas!, this.noteContext!);
        this.geometryRenderer.Initialize(this.mouseHandler, this.keyboardHandler, this.noteCanvas!, this.noteContext!);
        this.editor.Initialize();

        this.ResizeCanvas();
        window.addEventListener("resize", this.ResizeCanvas.bind(this));

        this.loop();
    }

    private Render(): void {
        this.noteContext!.clearRect(0, 0, this.noteCanvas!.width, this.noteCanvas!.height);

        if (this.modified) {
            this.notesRenderer.Render(this.content);
            this.modified = false;
        }

        this.geometryRenderer.Render(this.noteContext!);
    }

    private HandleEditorChange(content: string): void {
        this.content = content;
        this.modified = true;
    }

    private loop(): void {
        this.Render();

        requestAnimationFrame(this.loop.bind(this));
    }
}

const app = new App();
app.Initialize();
