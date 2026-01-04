window.addEventListener('message', event => {
	const message = event.data; // The json data that the extension sent
	switch (message.command) {
		case 'updateData':
			document.getElementById('error-message').style.display = 'none';
			document.getElementById('content').style.display = 'block';

			// Show where we searched
			const paths = message.searchedPaths || [];
			if (paths.length > 0) {
				document.getElementById('path-info').innerText = `Scanned directories:\n${paths.join('\n')}`;
			}

			renderUtil(message.data);
			break;
		case 'error':
			document.getElementById('error-message').innerText = message.message;
			document.getElementById('error-message').style.display = 'block';
			document.getElementById('content').style.display = 'none';
			break;
	}
});

function renderUtil(docs) {
	if (!docs) docs = [];

	// 1. Metrics
	const totalDocs = docs.length;
	let totalCompletion = 0;

	// Group by type
	const byType = {
		requirement: [],
		architecture: [],
		design: [],
		other: [] // For unknown types
	};

	docs.forEach(doc => {
		const comp = parseFloat(doc.completion) || 0;
		totalCompletion += comp;

		if (doc.type && byType[doc.type]) {
			byType[doc.type].push(doc);
		} else if (doc.type) {
			byType['other'].push(doc); // Fallback
		}
	});

	const avgCompletion = totalDocs > 0 ? (totalCompletion / totalDocs).toFixed(1) : 0;

	document.getElementById('total-docs').innerText = `Total Documents: ${totalDocs}`;
	document.getElementById('completion-rate').innerText = `Avg Completion: ${avgCompletion}%`;

	// 2. Progress Bars
	const progressContainer = document.getElementById('progress-bars');
	progressContainer.innerHTML = ''; // Clear

	Object.keys(byType).forEach(type => {
		const typeDocs = byType[type];
		if (typeDocs.length === 0) return;

		const typeAvg = typeDocs.reduce((acc, d) => acc + (parseFloat(d.completion) || 0), 0) / typeDocs.length;

		const div = document.createElement('div');
		div.className = 'progress-item';
		div.innerHTML = `
            <div class="progress-label">
                <span>${type.toUpperCase()} (${typeDocs.length})</span>
                <span>${typeAvg.toFixed(1)}%</span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${typeAvg}%"></div>
            </div>
        `;
		progressContainer.appendChild(div);
	});

	// 3. Traceability (Orphans)
	const graphContainer = document.getElementById('traceability-graph');
	graphContainer.innerHTML = '';

	const orphans = [];

	docs.forEach(doc => {
		if ((doc.type === 'architecture' || doc.type === 'design') && (!doc.links_to || doc.links_to.length === 0)) {
			orphans.push(doc);
		}
	});

	if (orphans.length > 0) {
		orphans.forEach(doc => {
			const div = document.createElement('div');
			div.className = 'traceability-item';
			div.innerText = `Orphaned ${doc.type}: ${doc.id}`;
			graphContainer.appendChild(div);
		});
	} else {
		if (totalDocs > 0) {
			graphContainer.innerText = "All Architecture and Design documents are linked!";
		} else {
			graphContainer.innerText = "No documents found.";
		}
	}

	if (totalDocs === 0) {
		graphContainer.innerHTML = '<em>No documents found. Please ensure your files are in .md format and contain the correct frontmatter.</em>';
	}
}
