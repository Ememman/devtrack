declare module 'vscode' {
  export interface Disposable {
    dispose(): unknown;
  }
  export interface Uri {
    readonly fsPath: string;
  }
  export interface WorkspaceFolder {
    readonly uri: Uri;
    readonly name: string;
  }
  export interface TextDocument {
    readonly uri: Uri;
    readonly languageId: string;
    readonly isUntitled: boolean;
  }
  export interface TextEditor {
    readonly document: TextDocument;
  }
  export interface SecretStorage {
    get(key: string): Thenable<string | undefined>;
    store(key: string, value: string): Thenable<void>;
    delete(key: string): Thenable<void>;
  }
  export interface Memento {
    get<T>(key: string): T | undefined;
    get<T>(key: string, defaultValue: T): T;
    update(key: string, value: unknown): Thenable<void>;
  }
  export interface ExtensionContext {
    readonly subscriptions: Disposable[];
    readonly secrets: SecretStorage;
    readonly globalState: Memento;
  }
  export enum StatusBarAlignment {
    Left = 1,
    Right = 2,
  }
  export interface StatusBarItem extends Disposable {
    text: string;
    tooltip?: string;
    command?: string;
    show(): void;
    hide(): void;
  }
  export namespace window {
    export const activeTextEditor: TextEditor | undefined;
    export function createStatusBarItem(alignment?: StatusBarAlignment, priority?: number): StatusBarItem;
    export function onDidChangeActiveTextEditor(listener: (e: TextEditor | undefined) => void): Disposable;
    export function onDidChangeWindowState(listener: (e: { focused: boolean }) => void): Disposable;
    export function showInputBox(options?: {
      prompt?: string;
      password?: boolean;
      placeHolder?: string;
    }): Thenable<string | undefined>;
    export function showInformationMessage(message: string): Thenable<string | undefined>;
    export function showWarningMessage(message: string): Thenable<string | undefined>;
  }
  export namespace workspace {
    export function getWorkspaceFolder(uri: Uri): WorkspaceFolder | undefined;
    export function getConfiguration(section?: string): { get<T>(key: string, fallback: T): T };
    export function onDidChangeTextDocument(listener: (e: { document: TextDocument }) => void): Disposable;
  }
  export namespace commands {
    export function registerCommand(command: string, callback: (...args: unknown[]) => unknown): Disposable;
  }
}
