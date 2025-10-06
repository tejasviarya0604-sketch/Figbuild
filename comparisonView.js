// Comparison View Controller
// Handles the display and interaction of comparison views

// Display difference markers on the images
function displayDifferenceMarkers(analysisResults) {
    if (!analysisResults || !analysisResults.differences) {
        return;
    }

    // Clear existing markers
    clearDifferenceMarkers();

    // Display markers for each view mode
    displayMarkersOnSideBySide(analysisResults.differences);
    displayMarkersOnOverlay(analysisResults.differences);
}

// Clear all existing difference markers
function clearDifferenceMarkers() {
    const markerContainers = [
        document.getElementById('figma-markers'),
        document.getElementById('build-markers'),
        document.getElementById('overlay-markers')
    ];

    markerContainers.forEach(container => {
        if (container) {
            container.innerHTML = '';
        }
    });
}

// Display markers on side-by-side view
function displayMarkersOnSideBySide(differences) {
    const figmaMarkers = document.getElementById('figma-markers');
    const buildMarkers = document.getElementById('build-markers');
    const figmaCanvas = document.getElementById('figma-canvas');
    const buildCanvas = document.getElementById('build-canvas');

    if (!figmaMarkers || !buildMarkers || !figmaCanvas || !buildCanvas) {
        return;
    }

    differences.forEach((difference, index) => {
        // Calculate marker position relative to canvas
        const figmaTransform = figmaCanvas._transform;
        const buildTransform = buildCanvas._transform;

        if (figmaTransform && buildTransform) {
            // Create marker for figma canvas
            const figmaMarker = createDifferenceMarker(difference, index, figmaTransform);
            figmaMarkers.appendChild(figmaMarker);

            // Create marker for build canvas  
            const buildMarker = createDifferenceMarker(difference, index, buildTransform);
            buildMarkers.appendChild(buildMarker);
        }
    });
}

// Display markers on overlay view
function displayMarkersOnOverlay(differences) {
    const overlayMarkers = document.getElementById('overlay-markers');
    const overlayCanvas = document.getElementById('overlay-canvas');

    if (!overlayMarkers || !overlayCanvas) {
        return;
    }

    differences.forEach((difference, index) => {
        // For overlay, use direct positioning
        const transform = {
            x: 0,
            y: 0,
            width: overlayCanvas.clientWidth,
            height: overlayCanvas.clientHeight,
            scale: Math.min(
                overlayCanvas.clientWidth / overlayCanvas.width,
                overlayCanvas.clientHeight / overlayCanvas.height
            )
        };

        const marker = createDifferenceMarker(difference, index, transform);
        overlayMarkers.appendChild(marker);
    });
}

// Create a difference marker element
function createDifferenceMarker(difference, index, canvasTransform) {
    const marker = document.createElement('div');
    marker.className = 'difference-marker';
    marker.setAttribute('data-issue', difference.description);
    marker.setAttribute('data-index', index);
    marker.setAttribute('data-category', difference.category);
    marker.setAttribute('data-severity', difference.severity);

    // Calculate position and size
    const scaleX = canvasTransform.width / (figmaImage?.width || buildImage?.width || 1);
    const scaleY = canvasTransform.height / (figmaImage?.height || buildImage?.height || 1);
    const scale = Math.min(scaleX, scaleY);

    const x = canvasTransform.x + (difference.x * scale);
    const y = canvasTransform.y + (difference.y * scale);
    const width = Math.max(difference.width * scale, 20); // Minimum width
    const height = Math.max(difference.height * scale, 20); // Minimum height

    // Apply styles
    marker.style.left = `${x}px`;
    marker.style.top = `${y}px`;
    marker.style.width = `${width}px`;
    marker.style.height = `${height}px`;

    // Set border color based on severity
    const severityColors = {
        critical: '#e53e3e',
        major: '#ed8936', 
        minor: '#38a169'
    };
    
    marker.style.borderColor = severityColors[difference.severity] || '#e53e3e';
    marker.style.backgroundColor = `${severityColors[difference.severity]}15` || '#e53e3e15';

    // Add click handler
    marker.addEventListener('click', () => {
        showDifferenceDetails(difference, index);
    });

    // Add hover effects
    marker.addEventListener('mouseenter', () => {
        highlightRelatedMarkers(difference.category);
        showTooltip(marker, difference);
    });

    marker.addEventListener('mouseleave', () => {
        clearHighlights();
        hideTooltip();
    });

    return marker;
}

// Show difference details in a modal or sidebar
function showDifferenceDetails(difference, index) {
    // Create or update details panel
    let detailsPanel = document.getElementById('difference-details-panel');
    
    if (!detailsPanel) {
        detailsPanel = createDetailsPanel();
        document.body.appendChild(detailsPanel);
    }

    // Populate details
    const content = `
        <div class="details-header">
            <h3>Issue #${index + 1}</h3>
            <button class="close-details" onclick="closeDetailsPanel()">×</button>
        </div>
        <div class="details-content">
            <div class="detail-item">
                <label>Type:</label>
                <span class="badge badge-${difference.severity}">${difference.type}</span>
            </div>
            <div class="detail-item">
                <label>Severity:</label>
                <span class="severity severity-${difference.severity}">${difference.severity}</span>
            </div>
            <div class="detail-item">
                <label>Category:</label>
                <span>${difference.category}</span>
            </div>
            <div class="detail-item">
                <label>Description:</label>
                <span>${difference.description}</span>
            </div>
            <div class="detail-item">
                <label>Location:</label>
                <span>X: ${difference.x}px, Y: ${difference.y}px</span>
            </div>
            <div class="detail-item">
                <label>Size:</label>
                <span>${difference.width}px × ${difference.height}px</span>
            </div>
            ${generateDetailedInfo(difference)}
        </div>
        <div class="details-actions">
            <button class="btn btn-primary" onclick="focusOnDifference(${index})">
                <i class="fas fa-crosshairs"></i> Focus on Issue
            </button>
            <button class="btn btn-secondary" onclick="markAsResolved(${index})">
                <i class="fas fa-check"></i> Mark as Resolved
            </button>
        </div>
    `;

    detailsPanel.innerHTML = content;
    detailsPanel.style.display = 'block';
}

// Generate detailed information based on difference type
function generateDetailedInfo(difference) {
    if (!difference.details) return '';

    let detailsHTML = '<div class="detailed-info">';
    
    switch (difference.type) {
        case 'color':
            if (difference.details.figmaColor && difference.details.buildColor) {
                detailsHTML += `
                    <div class="color-comparison">
                        <div class="color-item">
                            <label>Expected (Figma):</label>
                            <div class="color-swatch" style="background: ${rgbToHex(difference.details.figmaColor)}"></div>
                            <span>${rgbToHex(difference.details.figmaColor)}</span>
                        </div>
                        <div class="color-item">
                            <label>Actual (Build):</label>
                            <div class="color-swatch" style="background: ${rgbToHex(difference.details.buildColor)}"></div>
                            <span>${rgbToHex(difference.details.buildColor)}</span>
                        </div>
                        <div class="color-item">
                            <label>Difference:</label>
                            <span>${Math.round(difference.details.difference)} units</span>
                        </div>
                    </div>
                `;
            }
            break;
            
        case 'alignment':
            if (difference.details.offset) {
                detailsHTML += `
                    <div class="alignment-info">
                        <div class="offset-item">
                            <label>Horizontal Offset:</label>
                            <span>${Math.round(difference.details.offset.x)}px</span>
                        </div>
                        <div class="offset-item">
                            <label>Vertical Offset:</label>
                            <span>${Math.round(difference.details.offset.y)}px</span>
                        </div>
                    </div>
                `;
            }
            break;
            
        case 'spacing':
            if (difference.details.expectedSpacing !== undefined) {
                detailsHTML += `
                    <div class="spacing-info">
                        <div class="spacing-item">
                            <label>Expected Spacing:</label>
                            <span>${Math.round(difference.details.expectedSpacing)}px</span>
                        </div>
                        <div class="spacing-item">
                            <label>Actual Spacing:</label>
                            <span>${Math.round(difference.details.actualSpacing)}px</span>
                        </div>
                        <div class="spacing-item">
                            <label>Difference:</label>
                            <span>${Math.round(difference.details.difference)}px</span>
                        </div>
                    </div>
                `;
            }
            break;
    }
    
    detailsHTML += '</div>';
    return detailsHTML;
}

// Create details panel
function createDetailsPanel() {
    const panel = document.createElement('div');
    panel.id = 'difference-details-panel';
    panel.className = 'difference-details-panel';
    
    // Add styles
    panel.style.cssText = `
        position: fixed;
        top: 50%;
        right: 20px;
        transform: translateY(-50%);
        width: 350px;
        max-height: 80vh;
        background: white;
        border-radius: 15px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        z-index: 1000;
        display: none;
        overflow: hidden;
        border: 2px solid #e2e8f0;
    `;
    
    return panel;
}

// Close details panel
function closeDetailsPanel() {
    const panel = document.getElementById('difference-details-panel');
    if (panel) {
        panel.style.display = 'none';
    }
}

// Focus on a specific difference
function focusOnDifference(index) {
    const markers = document.querySelectorAll(`.difference-marker[data-index="${index}"]`);
    
    markers.forEach(marker => {
        // Temporarily highlight the marker
        marker.style.animation = 'pulse 2s';
        marker.style.borderWidth = '4px';
        marker.style.zIndex = '1000';
        
        // Scroll marker into view
        marker.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center',
            inline: 'center' 
        });
        
        // Reset after animation
        setTimeout(() => {
            marker.style.animation = '';
            marker.style.borderWidth = '2px';
            marker.style.zIndex = '';
        }, 2000);
    });
}

// Mark difference as resolved
function markAsResolved(index) {
    const markers = document.querySelectorAll(`.difference-marker[data-index="${index}"]`);
    
    markers.forEach(marker => {
        marker.classList.add('resolved');
        marker.style.opacity = '0.3';
        marker.style.filter = 'grayscale(100%)';
    });
    
    // Update statistics
    updateResolvedCount();
    closeDetailsPanel();
}

// Highlight related markers by category
function highlightRelatedMarkers(category) {
    const allMarkers = document.querySelectorAll('.difference-marker');
    
    allMarkers.forEach(marker => {
        if (marker.getAttribute('data-category') === category) {
            marker.style.borderWidth = '3px';
            marker.style.boxShadow = '0 0 15px rgba(102, 126, 234, 0.5)';
        } else {
            marker.style.opacity = '0.5';
        }
    });
}

// Clear all highlights
function clearHighlights() {
    const allMarkers = document.querySelectorAll('.difference-marker');
    
    allMarkers.forEach(marker => {
        if (!marker.classList.contains('resolved')) {
            marker.style.borderWidth = '2px';
            marker.style.boxShadow = '';
            marker.style.opacity = '1';
        }
    });
}

// Show tooltip
function showTooltip(marker, difference) {
    let tooltip = document.getElementById('marker-tooltip');
    
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'marker-tooltip';
        tooltip.style.cssText = `
            position: absolute;
            background: rgba(45, 55, 72, 0.95);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 12px;
            pointer-events: none;
            z-index: 10000;
            max-width: 200px;
            line-height: 1.4;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        `;
        document.body.appendChild(tooltip);
    }
    
    tooltip.textContent = difference.description;
    
    const rect = marker.getBoundingClientRect();
    tooltip.style.left = `${rect.left + rect.width / 2}px`;
    tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
    tooltip.style.transform = 'translateX(-50%)';
    tooltip.style.display = 'block';
}

// Hide tooltip
function hideTooltip() {
    const tooltip = document.getElementById('marker-tooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

// Update resolved count in statistics
function updateResolvedCount() {
    const resolvedMarkers = document.querySelectorAll('.difference-marker.resolved').length;
    const totalMarkers = document.querySelectorAll('.difference-marker').length;
    
    // Update UI to show progress
    let progressIndicator = document.getElementById('progress-indicator');
    if (!progressIndicator) {
        progressIndicator = document.createElement('div');
        progressIndicator.id = 'progress-indicator';
        progressIndicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: white;
            padding: 10px 20px;
            border-radius: 20px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            font-weight: 500;
            z-index: 1000;
        `;
        document.body.appendChild(progressIndicator);
    }
    
    const percentage = totalMarkers > 0 ? Math.round((resolvedMarkers / totalMarkers) * 100) : 0;
    progressIndicator.innerHTML = `
        <i class="fas fa-check-circle" style="color: #38a169; margin-right: 8px;"></i>
        ${resolvedMarkers}/${totalMarkers} issues resolved (${percentage}%)
    `;
}

// Keyboard shortcuts for navigation
document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
            case '1':
                event.preventDefault();
                switchMode('side-by-side');
                break;
            case '2':
                event.preventDefault();
                switchMode('overlay');
                break;
            case '3':
                event.preventDefault();
                switchMode('report');
                break;
            case 'r':
                event.preventDefault();
                resetView();
                break;
        }
    }
    
    // ESC to close details panel
    if (event.key === 'Escape') {
        closeDetailsPanel();
    }
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.1); }
        100% { transform: scale(1); }
    }
    
    .difference-details-panel .details-header {
        padding: 20px;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: #f8fafc;
    }
    
    .difference-details-panel .details-content {
        padding: 20px;
        max-height: 400px;
        overflow-y: auto;
    }
    
    .difference-details-panel .detail-item {
        margin-bottom: 15px;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .difference-details-panel .detail-item label {
        font-weight: 600;
        color: #4a5568;
        margin-right: 10px;
    }
    
    .difference-details-panel .badge {
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
    }
    
    .badge-critical { background: #fed7d7; color: #c53030; }
    .badge-major { background: #feebc8; color: #c05621; }
    .badge-minor { background: #c6f6d5; color: #2f855a; }
    
    .severity-critical { color: #c53030; }
    .severity-major { color: #c05621; }
    .severity-minor { color: #2f855a; }
    
    .color-swatch {
        width: 20px;
        height: 20px;
        border-radius: 4px;
        border: 1px solid #e2e8f0;
        display: inline-block;
        margin-right: 8px;
    }
    
    .details-actions {
        padding: 20px;
        border-top: 1px solid #e2e8f0;
        display: flex;
        gap: 10px;
        background: #f8fafc;
    }
    
    .btn {
        padding: 8px 16px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-weight: 500;
        transition: all 0.2s;
    }
    
    .btn-primary {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
    }
    
    .btn-secondary {
        background: #e2e8f0;
        color: #4a5568;
    }
    
    .btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    }
    
    .close-details {
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #718096;
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: all 0.2s;
    }
    
    .close-details:hover {
        background: #e2e8f0;
        color: #2d3748;
    }
`;
document.head.appendChild(style);