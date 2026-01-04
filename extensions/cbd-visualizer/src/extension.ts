import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as yaml from 'js-yaml';

// Create an output channel for logging
const outputChannel = vscode.window.createOutputChannel("CBD Visualizer");

export function activate(context: vscode.ExtensionContext) {
	outputChannel.appendLine('Congratulations, your extension "cbd-visualizer" is now active!');

	let currentPanel: vscode.WebviewPanel | undefined = undefined;

	let disposable = vscode.commands.registerCommand('cbd.openVisualizer', () => {
		const columnToShowIn = vscode.window.activeTextEditor
			? vscode.window.activeTextEditor.viewColumn
			: undefined;

		if (currentPanel) {
			currentPanel.reveal(columnToShowIn);
			updateWebview(currentPanel); // Ensure data is refreshed on show
		} else {
			currentPanel = vscode.window.createWebviewPanel(
				'cbdVisualizer',
				'CBD Visualizer',
				columnToShowIn || vscode.ViewColumn.One,
				{
					enableScripts: true,
					localResourceRoots: [
						vscode.Uri.file(path.join(context.extensionPath, 'media'))
					]
				}
			);

			currentPanel.webview.html = getWebviewContent(currentPanel.webview, context.extensionPath);

			// Send initial data
			updateWebview(currentPanel);

			// Handle disposing
			currentPanel.onDidDispose(
				() => {
					currentPanel = undefined;
				},
				null,
				context.subscriptions
			);
		}
	});

	context.subscriptions.push(disposable);

	// Watch for file changes in ALL workspace folders
	if (vscode.workspace.workspaceFolders) {
		for (const folder of vscode.workspace.workspaceFolders) {
			const docsPath = path.join(folder.uri.fsPath, 'swe_docs');
			const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(docsPath, '**/*.md'));

			const update = () => {
				if (currentPanel) {
					outputChannel.appendLine(`File change detected in ${docsPath}, updating...`);
					updateWebview(currentPanel);
				}
			};

			watcher.onDidChange(update);
			watcher.onDidCreate(update);
			watcher.onDidDelete(update);
			context.subscriptions.push(watcher);
		}
	}
}

function updateWebview(panel: vscode.WebviewPanel) {
	outputChannel.appendLine("Updating Webview...");

	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		outputChannel.appendLine("Error: No workspace folders open.");
		panel.webview.postMessage({
			command: 'error',
			message: 'No workspace folders are open. Please open a folder containing "swe_docs".'
		});
		return;
	}

	let foundDocsPath = false;
	let allDocs: any[] = [];
	const searchedPaths: string[] = [];

	// Search ALL folders
	for (const folder of workspaceFolders) {
		const docsPath = path.join(folder.uri.fsPath, 'swe_docs');
		searchedPaths.push(docsPath);

		if (fs.existsSync(docsPath)) {
			foundDocsPath = true;
			outputChannel.appendLine(`Found swe_docs at: ${docsPath}`);
			const docs = parseDocs(docsPath);
			allDocs = allDocs.concat(docs);
		} else {
			outputChannel.appendLine(`swe_docs NOT found at: ${docsPath}`);
		}
	}

	if (!foundDocsPath) {
		outputChannel.appendLine("Error: No swe_docs folder found in any workspace.");
		panel.webview.postMessage({
			command: 'error',
			message: `Could not find "swe_docs" folder.\nSearched in:\n${searchedPaths.join('\n')}`
		});
		return;
	}

	outputChannel.appendLine(`Total documents found: ${allDocs.length}`);
	panel.webview.postMessage({
		command: 'updateData',
		data: allDocs,
		searchedPaths: searchedPaths
	});
}

function parseDocs(rootPath: string) {
	const docs: any[] = [];
	try {
		outputChannel.appendLine(`Scanning for files in ${rootPath}...`);
		const files = getAllFiles(rootPath);
		outputChannel.appendLine(`Found ${files.length} total files.`);

		for (const file of files) {
			outputChannel.appendLine(`Checking file: ${file}`);
			if (file.toLowerCase().endsWith('.md')) {
				try {
					const content = fs.readFileSync(file, 'utf8');
					// Regex that supports \n or \r\n
					const frontmatterRegex = /^---[\r\n]+([\s\S]*?)[\r\n]+---/;
					const match = content.match(frontmatterRegex);
					if (match) {
						try {
							const frontmatter = yaml.load(match[1]) as any;
							outputChannel.appendLine(`  -> Parsed frontmatter successfully. ID: ${frontmatter.id}`);
							docs.push({
								...frontmatter,
								filePath: file
							});
						} catch (yamlErr) {
							outputChannel.appendLine(`  -> YAML Parsing Error: ${yamlErr}`);
						}
					} else {
						outputChannel.appendLine(`  -> No frontmatter match found. Content start: ${content.substring(0, 20).replace(/\n/g, '\\n').replace(/\r/g, '\\r')}`);
					}
				} catch (e) {
					outputChannel.appendLine(`  -> Error reading/parsing file ${file}: ${e}`);
				}
			} else {
				outputChannel.appendLine(`  -> Skipped (not .md)`);
			}
		}
	} catch (e) {
		outputChannel.appendLine(`Error in parseDocs: ${e}`);
	}

	return docs;
}

function getAllFiles(dirPath: string, arrayOfFiles: string[] = []) {
	if (!fs.existsSync(dirPath)) return arrayOfFiles;

	try {
		const files = fs.readdirSync(dirPath);
		files.forEach(function (file) {
			const fullPath = path.join(dirPath, file);
			if (fs.statSync(fullPath).isDirectory()) {
				arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
			} else {
				arrayOfFiles.push(fullPath);
			}
		});
	} catch (e) {
		outputChannel.appendLine(`Error reading directory ${dirPath}: ${e}`);
	}
	return arrayOfFiles;
}

function getWebviewContent(webview: vscode.Webview, extensionPath: string) {
	const scriptPathOnDisk = vscode.Uri.file(
		path.join(extensionPath, 'media', 'main.js')
	);
	const scriptUri = webview.asWebviewUri(scriptPathOnDisk);
	const stylePathOnDisk = vscode.Uri.file(
		path.join(extensionPath, 'media', 'style.css')
	);
	const styleUri = webview.asWebviewUri(stylePathOnDisk);

	return `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>CBD Visualizer</title>
        <link href="${styleUri}" rel="stylesheet">
    </head>
    <body>
        <div id="app">
            <h1>CBD Documentation Status</h1>

            <div id="error-message" style="color: var(--vscode-errorForeground); display: none; padding: 10px; border: 1px solid var(--vscode-errorForeground); border-radius: 4px; margin-bottom: 20px; white-space: pre-wrap;"></div>

            <div id="content">
                <div id="path-info" style="font-size: 0.9em; opacity: 0.8; margin-bottom: 20px; font-family: monospace;"></div>

                <div class="metrics">
                    <div class="card" id="total-docs">Loading...</div>
                    <div class="card" id="completion-rate">Loading...</div>
                </div>

                <div class="charts-container">
                     <div class="chart-box">
                        <h3>Progress by Phase</h3>
                        <div id="progress-bars"></div>
                     </div>
                     <div class="chart-box">
                        <h3>Traceability Links</h3>
                        <div id="traceability-graph"></div>
                     </div>
                </div>
            </div>
        </div>
        <script src="${scriptUri}"></script>
    </body>
    </html>`;
}

export function deactivate() { }
