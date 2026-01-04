# Void (VS Code) UI Customization Map

This guide helps you locate the source files for modifying specific UI elements in the Void codebase.
The core UI logic resides in `src/vs/workbench/browser/parts`.

## 🎨 Main UI Components

| UI Area | Description | Source Directory | Key File |
| :--- | :--- | :--- | :--- |
| **Title Bar** | Application title, menu bar, and window controls (minimize/close). | `src/vs/workbench/browser/parts/titlebar` | `titlebarPart.ts` |
| **Activity Bar** | The narrow vertical bar on the left with icons (Explorer, Search, etc.). | `src/vs/workbench/browser/parts/activitybar` | `activitybarPart.ts` |
| **Side Bar** | The collapsible pane extending from the Activity Bar (e.g., File Explorer view). | `src/vs/workbench/browser/parts/sidebar` | `sidebarPart.ts` |
| **Editor Area** | The main area where code is edited. | `src/vs/workbench/browser/parts/editor` | `editor.ts` / `editorPart.ts` |
| **Panel** | The bottom area (usually) containing Terminal, Output, Debug Console. | `src/vs/workbench/browser/parts/panel` | `panelPart.ts` |
| **Status Bar** | The bottom-most bar showing language, git branch, notifications. | `src/vs/workbench/browser/parts/statusbar` | `statusbarPart.ts` |

## 🧩 Other Important Locations

-   **Theming & Colors**: `src/vs/platform/theme/common/colorRegistry.ts` (Defines available colors)
-   **CSS / Layout**: Many components have corresponding `.css` files in their directories (e.g., `media/titlebarpart.css` inside the titlebar directory, often imported or referenced).
-   **Workbench Layout**: `src/vs/workbench/browser/layout.ts` (Manages how these parts fit together).

## 💡 Tips for Modifying

1.  **Logic Changes**: Modify the `.ts` classes (e.g., `TitlebarPart`).
2.  **Style Changes**: Look for `media/*.css` files within the component directories or `src/vs/workbench/browser/style.css`.
3.  **New Components**: If adding a completely new part, investigate `compositePart.ts` or how `sidebarPart.ts` inherits from the base classes.
