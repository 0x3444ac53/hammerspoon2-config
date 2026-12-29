type TaskResult = Awaited<ReturnType<typeof hs.task.runAsync>>;

let outputWindow: HSUIWindow | undefined;

function escapeHTML(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function closeOutput(): void {
    const window = outputWindow;
    outputWindow = undefined;
    window?.destroy();
}

export function showTaskResult(
    title: string,
    { stdout, stderr, exitCode }: TaskResult,
): void {
    closeOutput();

    const success = exitCode === 0;
    const status = success ? "Completed successfully" : "Failed";
    const statusColor = success ? "#a6e3a1" : "#f38ba8";

    const output = [stdout, stderr]
        .filter(Boolean)
        .join("\n\n");

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            height: 100vh;
            display: flex;
            flex-direction: column;
            background: #1e1e2e;
            color: #cdd6f4;
            font-family: -apple-system, sans-serif;
        }

        header {
            padding: 24px;
            border-bottom: 1px solid #313244;
        }

        h1 {
            margin: 0 0 12px;
            font-size: 22px;
            font-weight: 600;
        }

        .status {
            color: ${statusColor};
            font-size: 15px;
            font-weight: 600;
        }

        .exit-code {
            margin-top: 6px;
            color: #a6adc8;
            font-size: 12px;
        }

        main {
            flex: 1;
            min-height: 0;
            overflow: auto;
            padding: 20px 24px;
        }

        h2 {
            margin: 0 0 10px;
            color: #a6adc8;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 1.5px;
            text-transform: uppercase;
        }

        section + section {
            margin-top: 24px;
        }

        pre {
            margin: 0;
            padding: 16px;
            background: #11111b;
            border: 1px solid #313244;
            border-radius: 8px;
            font-family: "SF Mono", Menlo, monospace;
            font-size: 12px;
            line-height: 1.6;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            user-select: text;
        }

        .stderr {
            color: #f38ba8;
        }

        footer {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            padding: 16px 24px;
            border-top: 1px solid #313244;
        }

        button {
            padding: 9px 18px;
            border: none;
            border-radius: 6px;
            background: #313244;
            color: #cdd6f4;
            font-size: 13px;
            cursor: pointer;
        }

        button:hover {
            background: #45475a;
        }

        button.primary {
            background: #89b4fa;
            color: #11111b;
            font-weight: 600;
        }

        button.primary:hover {
            background: #b4befe;
        }
    </style>
</head>
<body>
    <header>
        <h1>${escapeHTML(title)}</h1>
        <div class="status">
            ${success ? "✓" : "✕"} ${status}
        </div>
        <div class="exit-code">
            Exit code: ${exitCode}
        </div>
    </header>

    <main>
        <section>
            <h2>Standard output</h2>
            <pre>${escapeHTML(stdout || "No output")}</pre>
        </section>

        ${stderr ? `
        <section>
            <h2>Standard error</h2>
            <pre class="stderr">${escapeHTML(stderr)}</pre>
        </section>
        ` : ""}
    </main>

    <footer>
        <button id="copy" onclick="copyOutput()">
            Copy output
        </button>

        <button class="primary" onclick="closeWindow()">
            Close
        </button>
    </footer>

    <script>
        async function copyOutput() {
            await webkit.messageHandlers.copy.postMessage(null);

            const button = document.getElementById("copy");
            button.textContent = "Copied!";

            setTimeout(() => {
                button.textContent = "Copy output";
            }, 1500);
        }

        function closeWindow() {
            webkit.messageHandlers.close.postMessage(null);
        }
    </script>
</body>
</html>`;

    const webview = hs.ui.webview()
        .onMessage("copy", () => {
            hs.pasteboard.writeString(output);
            return true;
        })
        .onMessage("close", () => {
            closeOutput();
        })
        .loadHTML(html);

    const screen = hs.screen.main()?.frame;

    const w = Math.min(800, screen?.w ?? 800);
    const h = Math.min(600, screen?.h ?? 600);

    const x = screen
        ? screen.x + (screen.w - w) / 2
        : 100;

    const y = screen
        ? screen.y + (screen.h - h) / 2
        : 100;

    const window = hs.ui.window({ x, y, w, h })
        .windowTitle(title)
        .titled(true)
        .closable(true)
        .allowResize(true)
        .backgroundColor("#1e1e2e")
        .webview(webview);

    outputWindow = window;

    window.onHide(() => {
        if (outputWindow === window) {
            closeOutput();
        }
    });

    window.show();
}
