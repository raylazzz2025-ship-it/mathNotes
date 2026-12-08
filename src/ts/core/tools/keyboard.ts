export default class KeyboardHandler {
    private keyStates: { [key: string]: boolean } = {};

    constructor() {
        window.addEventListener("keydown", (event) => {
            this.keyStates[event.key] = true;
        });
        window.addEventListener("keyup", (event) => {
            this.keyStates[event.key] = false;
        });
    }

    isKeyPressed(key: string): boolean {
        return this.keyStates[key] === true;
    }
}
