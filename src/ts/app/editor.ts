import * as monaco from "monaco-editor/editor/editor.api.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker";
import "monaco-editor/editor/contrib/suggest/browser/suggestController.js";
import CreateQuadraticSolution from "../core/quadratic-solver";

export default class Editor {
    private editor: monaco.editor.IStandaloneCodeEditor | null = null;
    private solve2dWidget: monaco.editor.IContentWidget | null = null;
    private readonly onEdit: (content: string) => void;

    constructor(onEdit: (content: string) => void) {
        this.onEdit = onEdit;
    }

    Initialize(): void {
        if (this.editor) {
            return;
        }

        const editorContainer = this.GetRequiredElement("#monaco-editor");
        const cursorStatus = this.GetRequiredElement("#cursor-status");
        const saveStatus = this.GetRequiredElement("#save-status-label");
        const saveIndicator = this.GetRequiredElement("#save-indicator");
        const fileUnsaved = this.GetRequiredElement("#file-unsaved");

        this.ConfigureWorker();
        this.ConfigureTheme();
        this.ConfigureLanguage();

        this.editor = this.CreateEditor(editorContainer);
        this.BindEvents(this.editor, cursorStatus, saveStatus, saveIndicator, fileUnsaved);
        this.DisposeOnHotReload();

        this.onEdit(this.editor.getValue());
    }

    private GetRequiredElement(selector: string): HTMLElement {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) {
            throw new Error(`Élément requis pour l'éditeur introuvable : ${selector}`);
        }

        return element;
    }

    private ConfigureWorker(): void {
        globalThis.MonacoEnvironment = {
            getWorker: () => new EditorWorker(),
        };
    }

    private ConfigureTheme(): void {
        monaco.editor.defineTheme("mathnotes-dark", {
            base: "vs-dark",
            inherit: true,
            rules: [
                { token: "comment", foreground: "#7F8C81", fontStyle: "italic" },
                { token: "number", foreground: "#A6D189" },
                { token: "string", foreground: "#E5C07B" },
                { token: "operator", foreground: "#CBA6F7" },
                { token: "keyword", foreground: "#C4A7E7", fontStyle: "bold" },
                { token: "identifier", foreground: "#C9D1E2" },
                { token: "brackets", foreground: "#E5C07B" },
                { token: "", foreground: "#C9D1E2" },
            ],
            colors: {
                "editor.background": "#171922",
                "editorGutter.background": "#171922",
                "editorLineNumber.foreground": "#555967",
                "editorLineNumber.activeForeground": "#a7a9b5",
                "editor.lineHighlightBackground": "#20222d",
                "editor.selectionBackground": "#514a8c80",
                "editorCursor.foreground": "#a69aff",
                "editorIndentGuide.background1": "#292b36",
                "editorIndentGuide.activeBackground1": "#474252",
                "editorWhitespace.foreground": "#323440",
            },
        });
    }

    private ConfigureLanguage(): void {
        const languageId = "mathnotes";

        monaco.languages.register({
            id: languageId,
            extensions: [".mn"],
            aliases: ["MathNotes"],
        });

        monaco.languages.setLanguageConfiguration(languageId, {
            brackets: [
                ["(", ")"],
                ["[", "]"],
                ["{", "}"],
            ],
            autoClosingPairs: [
                { open: "(", close: ")" },
                { open: "[", close: "]" },
                { open: "{", close: "}" },
                { open: '"', close: '"', notIn: ["string", "comment"] },
                { open: "'", close: "'", notIn: ["string", "comment"] },
            ],
            surroundingPairs: [
                { open: "(", close: ")" },
                { open: "[", close: "]" },
                { open: "{", close: "}" },
                { open: '"', close: '"' },
                { open: "'", close: "'" },
            ],
        });

        monaco.languages.setMonarchTokensProvider(languageId, {
            keywords: ["matrix", "vector", "transform"],
            tokenizer: {
                root: [
                    [/#.*$/, "comment"],
                    [/\b\d+(?:\.\d+)?\b/, "number"],
                    [/"/, { token: "string", next: "@doubleQuotedString" }],
                    [/'/, { token: "string", next: "@singleQuotedString" }],
                    [/[+\-*\/=]/, "operator"],
                    [/[{}()\[\]]/, "brackets"],
                    [
                        /[a-zA-Z_]\w*/,
                        {
                            cases: {
                                "@keywords": "keyword",
                                "@default": "identifier",
                            },
                        },
                    ],
                ],
                doubleQuotedString: [
                    [/[^\\"]+/, "string"],
                    [/\\./, "string.escape"],
                    [/"/, { token: "string", next: "@pop" }],
                ],
                singleQuotedString: [
                    [/[^\\']+/, "string"],
                    [/\\./, "string.escape"],
                    [/'/, { token: "string", next: "@pop" }],
                ],
            },
        });

        monaco.languages.registerCompletionItemProvider(languageId, {
            provideCompletionItems(model, position) {
                const word = model.getWordUntilPosition(position);

                return {
                    suggestions: [
                        {
                            label: "sum",
                            kind: monaco.languages.CompletionItemKind.Function,
                            insertText: "sum {n=$0} {} {}",
                            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                            range: {
                                startLineNumber: position.lineNumber,
                                endLineNumber: position.lineNumber,
                                startColumn: word.startColumn,
                                endColumn: word.endColumn,
                            },
                        },
                        {
                            label: "integral",
                            kind: monaco.languages.CompletionItemKind.Function,
                            insertText: "integral {$0} {} {dx}",
                            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                            range: {
                                startLineNumber: position.lineNumber,
                                endLineNumber: position.lineNumber,
                                startColumn: word.startColumn,
                                endColumn: word.endColumn,
                            },
                        },
                        {
                            label: "sqrt",
                            kind: monaco.languages.CompletionItemKind.Function,
                            insertText: "sqrt {$0}",
                            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                            range: {
                                startLineNumber: position.lineNumber,
                                endLineNumber: position.lineNumber,
                                startColumn: word.startColumn,
                                endColumn: word.endColumn,
                            },
                        },
                        {
                            label: "/solve2d",
                            kind: monaco.languages.CompletionItemKind.Function,
                            insertText: "solve2d",
                            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                            range: {
                                startLineNumber: position.lineNumber,
                                endLineNumber: position.lineNumber,
                                startColumn: word.startColumn,
                                endColumn: word.endColumn,
                            },
                        },
                    ],
                };
            },
        });
    }

    private CreateEditor(container: HTMLElement): monaco.editor.IStandaloneCodeEditor {
        return monaco.editor.create(container, {
            ariaLabel: "Éditeur de code MathNotes",
            automaticLayout: true,
            autoClosingBrackets: "always",
            autoClosingQuotes: "always",
            autoSurround: "languageDefined",
            bracketPairColorization: { enabled: true },
            fontFamily: '"DM Mono", monospace',
            fontSize: 13,
            insertSpaces: true,
            language: "mathnotes",
            lineHeight: 23,
            minimap: { enabled: false },
            padding: { top: 18, bottom: 18 },
            renderLineHighlight: "line",
            scrollBeyondLastLine: false,
            tabSize: 4,
            theme: "mathnotes-dark",
            value: "",
            wordWrap: "on",
        });
    }

    private BindEvents(
        editor: monaco.editor.IStandaloneCodeEditor,
        cursorStatus: HTMLElement,
        saveStatus: HTMLElement,
        saveIndicator: HTMLElement,
        fileUnsaved: HTMLElement,
    ): void {
        editor.onDidChangeCursorPosition(({ position }) => {
            cursorStatus.textContent = `Ln ${position.lineNumber}, Col ${position.column}`;
        });

        editor.onDidChangeModelContent(() => {
            this.onEdit(editor.getValue());
            saveStatus.textContent = "Modifié";
            saveIndicator.classList.add("is-dirty");
            fileUnsaved.classList.add("is-visible");

            if (this.solve2dWidget) {
                editor.removeContentWidget(this.solve2dWidget);
                this.solve2dWidget = null;
            }

            if (this.TryOpenSolve2dWidget(editor)) {
                return;
            }

            const position = editor.getPosition();
            const word = position && editor.getModel()?.getWordAtPosition(position);
            if (word?.word === "sum" && position?.column === word.endColumn) {
                editor.trigger("sum-completion", "editor.action.triggerSuggest", {});
            }
        });

        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
            saveStatus.textContent = "Enregistré";
            saveIndicator.classList.remove("is-dirty");
            fileUnsaved.classList.remove("is-visible");
        });
    }

    private TryOpenSolve2dWidget(editor: monaco.editor.IStandaloneCodeEditor): boolean {
        const model = editor.getModel();
        const position = editor.getPosition();
        if (!model || !position || position.column !== model.getLineMaxColumn(position.lineNumber)) {
            return false;
        }

        const linePrefix = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
        if (!/^\s*\/solve2d$/.test(linePrefix)) {
            return false;
        }

        const commandRange = new monaco.Range(position.lineNumber, 1, position.lineNumber, position.column);
        if (!editor.executeEdits("mathnotes.solve2d.command", [{ range: commandRange, text: "" }])) {
            return false;
        }

        const anchor = new monaco.Position(position.lineNumber, 1);
        editor.setPosition(anchor);
        this.OpenSolve2dWidget(editor, anchor);
        return true;
    }

    private OpenSolve2dWidget(editor: monaco.editor.IStandaloneCodeEditor, anchor: monaco.Position): void {
        const form = document.createElement("form");
        form.className = "solve2d-widget";
        form.setAttribute("role", "dialog");
        form.setAttribute("aria-label", "Solve a second-degree equation");
        form.noValidate = true;

        const title = document.createElement("h2");
        title.className = "solve2d-title";
        title.textContent = "Solve a second-degree equation";

        const description = document.createElement("p");
        description.className = "solve2d-description";
        description.textContent = "Enter the coefficients for a * x^2 + b * x + c = 0";

        const fields = document.createElement("div");
        fields.className = "solve2d-fields";
        const inputs: HTMLInputElement[] = [];

        for (const coefficient of ["a", "b", "c"]) {
            const label = document.createElement("label");
            label.className = "solve2d-field";
            label.textContent = coefficient;

            const input = document.createElement("input");
            input.type = "number";
            input.step = "any";
            input.required = true;
            input.autocomplete = "off";
            input.setAttribute("aria-label", `Coefficient ${coefficient}`);
            label.append(input);
            fields.append(label);
            inputs.push(input);
        }

        const error = document.createElement("p");
        error.className = "solve2d-error";
        error.setAttribute("role", "alert");
        error.hidden = true;

        const actions = document.createElement("div");
        actions.className = "solve2d-actions";

        const cancel = document.createElement("button");
        cancel.className = "solve2d-cancel";
        cancel.type = "button";
        cancel.textContent = "Cancel";

        const solve = document.createElement("button");
        solve.className = "solve2d-submit";
        solve.type = "submit";
        solve.textContent = "Solve";

        actions.append(cancel, solve);
        form.append(title, description, fields, error, actions);

        const widget: monaco.editor.IContentWidget = {
            getId: () => "mathnotes.solve2d",
            getDomNode: () => form,
            getPosition: () => ({
                position: anchor,
                preference: [
                    monaco.editor.ContentWidgetPositionPreference.BELOW,
                    monaco.editor.ContentWidgetPositionPreference.ABOVE,
                ],
            }),
        };
        this.solve2dWidget = widget;
        editor.addContentWidget(widget);
        editor.layoutContentWidget(widget);

        const close = (): void => {
            if (this.solve2dWidget === widget) {
                editor.removeContentWidget(widget);
                this.solve2dWidget = null;
            }
            editor.focus();
        };

        const showError = (message: string): void => {
            error.textContent = message;
            error.hidden = false;
        };

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            const [a, b, c] = inputs.map((input) => input.valueAsNumber);
            let steps: string[];
            try {
                steps = CreateQuadraticSolution(a, b, c);
            } catch (error) {
                if (error instanceof RangeError) {
                    showError(error.message);
                    return;
                }
                throw error;
            }

            const model = editor.getModel();
            if (!model || anchor.lineNumber > model.getLineCount()) {
                showError("The insertion point is no longer available.");
                return;
            }

            const insertionRange = new monaco.Range(anchor.lineNumber, anchor.column, anchor.lineNumber, anchor.column);
            if (!editor.executeEdits("mathnotes.solve2d.result", [{ range: insertionRange, text: steps.join("\n") }])) {
                showError("Could not insert the solution into the editor.");
                return;
            }

            close();
            const lastLine = steps[steps.length - 1];
            editor.setPosition(new monaco.Position(anchor.lineNumber + steps.length - 1, lastLine.length + 1));
            editor.focus();
        });

        cancel.addEventListener("click", close);
        form.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                close();
            }
        });

        requestAnimationFrame(() => {
            if (this.solve2dWidget === widget) {
                inputs[0].focus();
            }
        });
    }

    private DisposeOnHotReload(): void {
        if (import.meta.hot) {
            import.meta.hot.dispose(() => {
                if (this.solve2dWidget && this.editor) {
                    this.editor.removeContentWidget(this.solve2dWidget);
                    this.solve2dWidget = null;
                }
                this.editor?.dispose();
                this.editor = null;
            });
        }
    }
}
