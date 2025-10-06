// Report Generator
// Handles the creation and display of analysis reports

// Generate and display the comparison report
function generateReport(analysisResults) {
    if (!analysisResults) {
        console.error('No analysis results provided');
        return;
    }

    // Update statistics display
    updateReportStatistics(analysisResults.statistics);
    
    // Generate and display issues list
    displayIssuesList(analysisResults.differences);
    
    // Set up filtering functionality
    setupReportFiltering(analysisResults.differences);
}

// Update report statistics in the header
function updateReportStatistics(statistics) {
    const totalIssuesElement = document.getElementById('total-issues');
    const criticalIssuesElement = document.getElementById('critical-issues');
    const minorIssuesElement = document.getElementById('minor-issues');
    
    if (totalIssuesElement) {
        totalIssuesElement.textContent = statistics.totalIssues || 0;
    }
    
    if (criticalIssuesElement) {
        criticalIssuesElement.textContent = statistics.criticalIssues || 0;
    }
    
    if (minorIssuesElement) {
        // Combine major and minor for display
        minorIssuesElement.textContent = (statistics.majorIssues || 0) + (statistics.minorIssues || 0);
    }
}

// Display the list of issues in the report view
function displayIssuesList(differences) {
    const issuesList = document.getElementById('issues-list');
    
    if (!issuesList) {
        console.error('Issues list element not found');
        return;
    }
    
    // Clear existing content
    issuesList.innerHTML = '';
    
    if (!differences || differences.length === 0) {
        issuesList.innerHTML = `
            <div class="no-issues">
                <i class="fas fa-check-circle" style="font-size: 3rem; color: #38a169; margin-bottom: 1rem;"></i>
                <h3>No Issues Detected!</h3>
                <p>The implementation appears to match the design perfectly.</p>
            </div>
        `;
        return;
    }
    
    // Sort differences by severity
    const sortedDifferences = sortDifferencesBySeverity(differences);
    
    // Create issue items
    sortedDifferences.forEach((difference, index) => {
        const issueItem = createIssueItem(difference, index);
        issuesList.appendChild(issueItem);
    });
}

// Sort differences by severity (critical first, then major, then minor)
function sortDifferencesBySeverity(differences) {
    const severityOrder = { 'critical': 0, 'major': 1, 'minor': 2 };
    
    return differences.slice().sort((a, b) => {
        const orderA = severityOrder[a.severity] !== undefined ? severityOrder[a.severity] : 3;
        const orderB = severityOrder[b.severity] !== undefined ? severityOrder[b.severity] : 3;
        return orderA - orderB;
    });
}

// Create an individual issue item element
function createIssueItem(difference, index) {
    const issueItem = document.createElement('div');
    issueItem.className = 'issue-item';
    issueItem.setAttribute('data-category', difference.category);
    issueItem.setAttribute('data-severity', difference.severity);
    issueItem.setAttribute('data-index', index);
    
    const severityIcon = getSeverityIcon(difference.severity);
    const categoryIcon = getCategoryIcon(difference.category);
    const priorityLabel = getPriorityLabel(difference.severity);
    
    issueItem.innerHTML = `
        <div class="issue-severity ${difference.severity}"></div>
        <div class="issue-content">
            <div class="issue-header">
                <div class="issue-title">
                    ${categoryIcon} ${difference.description}
                </div>
                <div class="issue-meta">
                    <span class="priority-badge priority-${difference.severity}">
                        ${severityIcon} ${priorityLabel}
                    </span>
                    <span class="category-badge">${difference.category}</span>
                </div>
            </div>
            <div class="issue-description">
                ${generateIssueDescription(difference)}
            </div>
            <div class="issue-actions">
                <button class="issue-location" onclick="focusOnIssue(${index})">
                    <i class="fas fa-crosshairs"></i> Locate
                </button>
                <button class="issue-details-btn" onclick="showIssueDetails(${index})">
                    <i class="fas fa-info-circle"></i> Details
                </button>
                ${generateQuickFixButton(difference, index)}
            </div>
        </div>
    `;
    
    return issueItem;
}

// Generate detailed description for an issue
function generateIssueDescription(difference) {
    let description = `<strong>Location:</strong> ${difference.x}px, ${difference.y}px (${difference.width}px × ${difference.height}px)<br>`;
    
    switch (difference.type) {
        case 'color':
            if (difference.details && difference.details.figmaColor && difference.details.buildColor) {
                description += `<strong>Expected:</strong> ${rgbToHex(difference.details.figmaColor)}<br>`;
                description += `<strong>Actual:</strong> ${rgbToHex(difference.details.buildColor)}<br>`;
                description += `<strong>Difference:</strong> ${Math.round(difference.details.difference)} color units`;
            }
            break;
            
        case 'alignment':
            if (difference.details && difference.details.offset) {
                description += `<strong>Horizontal offset:</strong> ${Math.round(difference.details.offset.x)}px<br>`;
                description += `<strong>Vertical offset:</strong> ${Math.round(difference.details.offset.y)}px`;
            }
            break;
            
        case 'spacing':
            if (difference.details) {
                description += `<strong>Expected spacing:</strong> ${Math.round(difference.details.expectedSpacing)}px<br>`;
                description += `<strong>Actual spacing:</strong> ${Math.round(difference.details.actualSpacing)}px<br>`;
                description += `<strong>Difference:</strong> ${Math.round(difference.details.difference)}px`;
            }
            break;
            
        case 'structural':
            description += `<strong>Type:</strong> Structural difference detected<br>`;
            description += `<strong>Impact:</strong> Layout or component structure mismatch`;
            break;
            
        default:
            description += `<strong>Type:</strong> ${difference.type}<br>`;
            description += `<strong>Details:</strong> ${difference.description}`;
    }
    
    return description;
}

// Generate quick fix button if applicable
function generateQuickFixButton(difference, index) {
    // Only show quick fix for certain types of issues
    if (['color', 'spacing', 'alignment'].includes(difference.type)) {
        return `
            <button class="quick-fix-btn" onclick="suggestQuickFix(${index})" title="Get fix suggestion">
                <i class="fas fa-magic"></i> Suggest Fix
            </button>
        `;
    }
    return '';
}

// Get severity icon
function getSeverityIcon(severity) {
    const icons = {
        'critical': '<i class="fas fa-exclamation-triangle"></i>',
        'major': '<i class="fas fa-exclamation-circle"></i>',
        'minor': '<i class="fas fa-info-circle"></i>'
    };
    return icons[severity] || icons['minor'];
}

// Get category icon
function getCategoryIcon(category) {
    const icons = {
        'color': '<i class="fas fa-palette"></i>',
        'alignment': '<i class="fas fa-align-center"></i>',
        'spacing': '<i class="fas fa-arrows-alt-h"></i>',
        'typography': '<i class="fas fa-font"></i>',
        'layout': '<i class="fas fa-th-large"></i>'
    };
    return icons[category] || '<i class="fas fa-bug"></i>';
}

// Get priority label
function getPriorityLabel(severity) {
    const labels = {
        'critical': 'Critical',
        'major': 'Major',
        'minor': 'Minor'
    };
    return labels[severity] || 'Unknown';
}

// Set up filtering functionality for the report
function setupReportFiltering(differences) {
    const filterButtons = document.querySelectorAll('.category-filter');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const category = button.getAttribute('data-category');
            filterIssues(category);
            
            // Update active state
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
        });
    });
}

// Filter issues by category
function filterIssues(category) {
    const issueItems = document.querySelectorAll('.issue-item');
    
    issueItems.forEach(item => {
        const itemCategory = item.getAttribute('data-category');
        
        if (category === 'all' || itemCategory === category) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
    
    // Update visible count
    const visibleItems = document.querySelectorAll('.issue-item[style*="flex"], .issue-item:not([style*="none"])');
    updateFilterCount(category, visibleItems.length);
}

// Update filter count display
function updateFilterCount(category, count) {
    const activeFilter = document.querySelector('.category-filter.active');
    if (activeFilter) {
        const originalText = activeFilter.textContent.split(' (')[0];
        activeFilter.textContent = count > 0 ? `${originalText} (${count})` : originalText;
    }
}

// Focus on a specific issue (scroll to it and highlight it)
function focusOnIssue(index) {
    // Switch to side-by-side view if not already there
    if (currentMode !== 'side-by-side') {
        switchMode('side-by-side');
    }
    
    // Focus on the difference marker
    setTimeout(() => {
        focusOnDifference(index);
    }, 500);
}

// Show detailed information about an issue
function showIssueDetails(index) {
    if (analysisResults && analysisResults.differences && analysisResults.differences[index]) {
        showDifferenceDetails(analysisResults.differences[index], index);
    }
}

// Suggest quick fix for an issue
function suggestQuickFix(index) {
    if (!analysisResults || !analysisResults.differences || !analysisResults.differences[index]) {
        return;
    }
    
    const difference = analysisResults.differences[index];
    const suggestion = generateFixSuggestion(difference);
    
    // Show fix suggestion in a modal
    showFixSuggestionModal(difference, suggestion);
}

// Generate fix suggestion based on issue type
function generateFixSuggestion(difference) {
    const suggestions = {
        color: generateColorFixSuggestion(difference),
        alignment: generateAlignmentFixSuggestion(difference),
        spacing: generateSpacingFixSuggestion(difference),
        structural: generateStructuralFixSuggestion(difference)
    };
    
    return suggestions[difference.type] || {
        title: 'Manual Review Required',
        description: 'This issue requires manual review and fixing.',
        code: null
    };
}

// Generate color fix suggestion
function generateColorFixSuggestion(difference) {
    if (!difference.details || !difference.details.figmaColor) {
        return {
            title: 'Color Fix Required',
            description: 'Update the color to match the design.',
            code: null
        };
    }
    
    const expectedColor = rgbToHex(difference.details.figmaColor);
    
    return {
        title: 'Color Fix Suggestion',
        description: `Update the element color to match the design specification.`,
        code: `/* CSS */
.your-element {
    color: ${expectedColor};
    /* or */
    background-color: ${expectedColor};
}

/* Tailwind CSS */
<div className="text-[${expectedColor}]">
<!-- or -->
<div className="bg-[${expectedColor}]">`,
        steps: [
            'Locate the element in your CSS or component file',
            `Change the color property to ${expectedColor}`,
            'Test the change in your development environment',
            'Verify the color matches the Figma design'
        ]
    };
}

// Generate alignment fix suggestion
function generateAlignmentFixSuggestion(difference) {
    if (!difference.details || !difference.details.offset) {
        return {
            title: 'Alignment Fix Required',
            description: 'Adjust the element position to match the design.',
            code: null
        };
    }
    
    const { x: offsetX, y: offsetY } = difference.details.offset;
    const adjustX = offsetX > 0 ? `left: -${Math.round(offsetX)}px` : `left: ${Math.round(Math.abs(offsetX))}px`;
    const adjustY = offsetY > 0 ? `top: -${Math.round(offsetY)}px` : `top: ${Math.round(Math.abs(offsetY))}px`;
    
    return {
        title: 'Alignment Fix Suggestion',
        description: 'Adjust the position to align with the design.',
        code: `/* CSS Position Adjustment */
.your-element {
    position: relative;
    ${adjustX};
    ${adjustY};
}

/* CSS Flexbox/Grid Alternative */
.parent-container {
    display: flex;
    align-items: center; /* or flex-start/flex-end */
    justify-content: center; /* or flex-start/flex-end */
}

/* Margin Adjustment */
.your-element {
    margin-left: ${offsetX > 0 ? '-' : ''}${Math.round(Math.abs(offsetX))}px;
    margin-top: ${offsetY > 0 ? '-' : ''}${Math.round(Math.abs(offsetY))}px;
}`,
        steps: [
            'Identify the misaligned element',
            'Choose the appropriate positioning method (position, flexbox, margin)',
            'Apply the suggested adjustments',
            'Test responsiveness across different screen sizes'
        ]
    };
}

// Generate spacing fix suggestion
function generateSpacingFixSuggestion(difference) {
    if (!difference.details) {
        return {
            title: 'Spacing Fix Required',
            description: 'Adjust spacing to match the design.',
            code: null
        };
    }
    
    const expectedSpacing = Math.round(difference.details.expectedSpacing);
    const spacingDiff = Math.round(difference.details.difference);
    const adjustment = difference.details.actualSpacing > difference.details.expectedSpacing ? 
        `reduce by ${spacingDiff}px` : `increase by ${spacingDiff}px`;
    
    return {
        title: 'Spacing Fix Suggestion',
        description: `Adjust spacing to ${expectedSpacing}px (${adjustment}).`,
        code: `/* CSS Margin/Padding */
.your-element {
    margin: ${expectedSpacing}px;
    /* or */
    padding: ${expectedSpacing}px;
    /* or for specific sides */
    margin-bottom: ${expectedSpacing}px;
}

/* CSS Gap (for Flexbox/Grid) */
.container {
    display: flex;
    gap: ${expectedSpacing}px;
}

/* Tailwind CSS */
<div className="m-[${expectedSpacing}px]">
<!-- or -->
<div className="space-y-[${expectedSpacing}px]">`,
        steps: [
            'Locate the elements with incorrect spacing',
            'Determine if you need to adjust margin, padding, or gap',
            `Set the spacing to ${expectedSpacing}px`,
            'Verify the spacing matches the design specification'
        ]
    };
}

// Generate structural fix suggestion
function generateStructuralFixSuggestion(difference) {
    return {
        title: 'Structural Review Required',
        description: 'The layout structure differs from the design. Manual review is recommended.',
        code: `/* Common structural fixes */

/* Flexbox Layout */
.container {
    display: flex;
    flex-direction: row; /* or column */
    align-items: center;
    justify-content: space-between;
}

/* Grid Layout */
.container {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
}

/* Box Model Check */
.element {
    box-sizing: border-box;
    width: 100%;
    max-width: 400px;
}`,
        steps: [
            'Compare the HTML structure with the Figma design',
            'Check if elements are grouped correctly',
            'Verify the use of appropriate layout methods (flexbox, grid, etc.)',
            'Ensure proper nesting and semantic structure',
            'Test the layout across different screen sizes'
        ]
    };
}

// Show fix suggestion modal
function showFixSuggestionModal(difference, suggestion) {
    let modal = document.getElementById('fix-suggestion-modal');
    
    if (!modal) {
        modal = createFixSuggestionModal();
        document.body.appendChild(modal);
    }
    
    const content = `
        <div class="modal-header">
            <h3>${suggestion.title}</h3>
            <button class="close-modal" onclick="closeFixSuggestionModal()">&times;</button>
        </div>
        <div class="modal-content">
            <div class="suggestion-description">
                <p>${suggestion.description}</p>
            </div>
            
            ${suggestion.code ? `
                <div class="code-suggestion">
                    <h4>Suggested Code:</h4>
                    <pre><code>${suggestion.code}</code></pre>
                    <button class="copy-code-btn" onclick="copyCodeToClipboard()">
                        <i class="fas fa-copy"></i> Copy Code
                    </button>
                </div>
            ` : ''}
            
            ${suggestion.steps ? `
                <div class="fix-steps">
                    <h4>Steps to Fix:</h4>
                    <ol>
                        ${suggestion.steps.map(step => `<li>${step}</li>`).join('')}
                    </ol>
                </div>
            ` : ''}
        </div>
        <div class="modal-actions">
            <button class="btn btn-primary" onclick="closeFixSuggestionModal()">Got it!</button>
        </div>
    `;
    
    modal.innerHTML = content;
    modal.style.display = 'flex';
}

// Create fix suggestion modal
function createFixSuggestionModal() {
    const modal = document.createElement('div');
    modal.id = 'fix-suggestion-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;
    
    return modal;
}

// Close fix suggestion modal
function closeFixSuggestionModal() {
    const modal = document.getElementById('fix-suggestion-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Copy code to clipboard
function copyCodeToClipboard() {
    const codeElement = document.querySelector('#fix-suggestion-modal code');
    if (codeElement) {
        navigator.clipboard.writeText(codeElement.textContent).then(() => {
            // Show success feedback
            const copyBtn = document.querySelector('.copy-code-btn');
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
            copyBtn.style.background = '#38a169';
            
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
                copyBtn.style.background = '';
            }, 2000);
        });
    }
}

// Generate report data for export
function generateReportData(analysisResults) {
    return {
        timestamp: new Date().toISOString(),
        summary: {
            totalIssues: analysisResults.statistics.totalIssues,
            criticalIssues: analysisResults.statistics.criticalIssues,
            majorIssues: analysisResults.statistics.majorIssues,
            minorIssues: analysisResults.statistics.minorIssues,
            categories: getCategoryBreakdown(analysisResults.differences)
        },
        issues: analysisResults.differences.map((diff, index) => ({
            id: index + 1,
            type: diff.type,
            category: diff.category,
            severity: diff.severity,
            description: diff.description,
            location: {
                x: diff.x,
                y: diff.y,
                width: diff.width,
                height: diff.height
            },
            details: diff.details,
            suggestion: generateFixSuggestion(diff)
        })),
        metadata: {
            toolVersion: '1.0.0',
            analysisDate: new Date().toLocaleDateString(),
            figmaImageDimensions: figmaImage ? { width: figmaImage.width, height: figmaImage.height } : null,
            buildImageDimensions: buildImage ? { width: buildImage.width, height: buildImage.height } : null
        }
    };
}

// Get category breakdown for summary
function getCategoryBreakdown(differences) {
    const categories = {};
    
    differences.forEach(diff => {
        if (!categories[diff.category]) {
            categories[diff.category] = 0;
        }
        categories[diff.category]++;
    });
    
    return categories;
}

// Add styles for the fix suggestion modal
const reportStyle = document.createElement('style');
reportStyle.textContent = `
    .no-issues {
        text-align: center;
        padding: 60px 20px;
        color: #718096;
    }
    
    .issue-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 10px;
    }
    
    .issue-meta {
        display: flex;
        gap: 8px;
        align-items: center;
    }
    
    .priority-badge, .category-badge {
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
    }
    
    .priority-critical { background: #fed7d7; color: #c53030; }
    .priority-major { background: #feebc8; color: #c05621; }
    .priority-minor { background: #c6f6d5; color: #2f855a; }
    
    .category-badge {
        background: #e6f3ff;
        color: #667eea;
    }
    
    .issue-actions {
        display: flex;
        gap: 8px;
        margin-top: 15px;
    }
    
    .issue-details-btn, .quick-fix-btn {
        padding: 6px 12px;
        border: 1px solid #e2e8f0;
        background: white;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        color: #4a5568;
        transition: all 0.2s;
    }
    
    .issue-details-btn:hover, .quick-fix-btn:hover {
        border-color: #667eea;
        color: #667eea;
    }
    
    .quick-fix-btn {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
    }
    
    .quick-fix-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(102, 126, 234, 0.2);
    }
    
    #fix-suggestion-modal .modal-header,
    #fix-suggestion-modal .modal-content,
    #fix-suggestion-modal .modal-actions {
        background: white;
        margin: 0;
        max-width: 600px;
        width: 100%;
        border-radius: 15px;
        overflow: hidden;
    }
    
    #fix-suggestion-modal .modal-header {
        padding: 20px;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: #f8fafc;
    }
    
    #fix-suggestion-modal .modal-content {
        padding: 20px;
        max-height: 70vh;
        overflow-y: auto;
    }
    
    #fix-suggestion-modal .code-suggestion {
        margin: 20px 0;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
    }
    
    #fix-suggestion-modal .code-suggestion h4 {
        background: #f8fafc;
        padding: 10px 15px;
        margin: 0;
        border-bottom: 1px solid #e2e8f0;
    }
    
    #fix-suggestion-modal pre {
        margin: 0;
        padding: 15px;
        background: #2d3748;
        color: #e2e8f0;
        overflow-x: auto;
        font-family: 'Monaco', 'Consolas', monospace;
        font-size: 13px;
        line-height: 1.4;
    }
    
    .copy-code-btn {
        position: absolute;
        top: 10px;
        right: 10px;
        padding: 6px 12px;
        background: rgba(255, 255, 255, 0.1);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.2s;
    }
    
    .copy-code-btn:hover {
        background: rgba(255, 255, 255, 0.2);
    }
    
    .code-suggestion {
        position: relative;
    }
    
    .fix-steps ol {
        padding-left: 20px;
    }
    
    .fix-steps li {
        margin-bottom: 8px;
        line-height: 1.5;
    }
    
    #fix-suggestion-modal .modal-actions {
        padding: 20px;
        border-top: 1px solid #e2e8f0;
        background: #f8fafc;
        text-align: right;
    }
`;
document.head.appendChild(reportStyle);