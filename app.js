// Global variables
let figmaImage = null;
let buildImage = null;
let currentMode = 'side-by-side';
let analysisResults = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeFileUploads();
    initializeImagePreview();
});

// Initialize file upload functionality
function initializeFileUploads() {
    const figmaInput = document.getElementById('figma-input');
    const buildInput = document.getElementById('build-input');
    const figmaUpload = document.getElementById('figma-upload');
    const buildUpload = document.getElementById('build-upload');

    // File input change handlers
    figmaInput.addEventListener('change', (e) => handleFileSelect(e, 'figma'));
    buildInput.addEventListener('change', (e) => handleFileSelect(e, 'build'));

    // Drag and drop functionality
    setupDragAndDrop(figmaUpload, figmaInput, 'figma');
    setupDragAndDrop(buildUpload, buildInput, 'build');
}

function setupDragAndDrop(uploadBox, fileInput, type) {
    uploadBox.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadBox.classList.add('drag-over');
    });

    uploadBox.addEventListener('dragleave', (e) => {
        e.preventDefault();
        uploadBox.classList.remove('drag-over');
    });

    uploadBox.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadBox.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('image/')) {
            handleFile(files[0], type);
        }
    });
}

function handleFileSelect(event, type) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
        handleFile(file, type);
    }
}

function handleFile(file, type) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            if (type === 'figma') {
                figmaImage = img;
                showImagePreview('figma', e.target.result);
            } else {
                buildImage = img;
                showImagePreview('build', e.target.result);
            }
            
            checkBothImagesLoaded();
        };
        img.src = e.target.result;
    };
    
    reader.readAsDataURL(file);
}

function showImagePreview(type, src) {
    const preview = document.getElementById(`${type}-preview`);
    const uploadContent = preview.previousElementSibling;
    const image = document.getElementById(`${type}-image`);
    
    image.src = src;
    uploadContent.style.display = 'none';
    preview.style.display = 'block';
}

function removeImage(type) {
    const preview = document.getElementById(`${type}-preview`);
    const uploadContent = preview.previousElementSibling;
    const input = document.getElementById(`${type}-input`);
    
    if (type === 'figma') {
        figmaImage = null;
    } else {
        buildImage = null;
    }
    
    input.value = '';
    preview.style.display = 'none';
    uploadContent.style.display = 'flex';
    
    checkBothImagesLoaded();
}

function checkBothImagesLoaded() {
    const actionButtons = document.getElementById('action-buttons');
    
    if (figmaImage && buildImage) {
        actionButtons.style.display = 'block';
    } else {
        actionButtons.style.display = 'none';
        // Hide comparison section if images are removed
        const comparisonSection = document.getElementById('comparison-section');
        comparisonSection.style.display = 'none';
    }
}

async function startComparison() {
    console.log('startComparison called');
    console.log('figmaImage:', figmaImage);
    console.log('buildImage:', buildImage);
    
    if (!figmaImage || !buildImage) {
        alert('Please upload both images before starting comparison.');
        return;
    }

    // Show loading overlay
    console.log('Showing loading overlay...');
    showLoading('Initializing comparison...');

    try {
        // Hide upload section and show comparison
        document.getElementById('upload-section').style.display = 'none';
        document.getElementById('comparison-section').style.display = 'block';

        // Update loading status
        updateLoadingStatus('Analyzing images for differences...');

        // Initialize comparison views
        console.log('Initializing comparison views...');
        await initializeComparisonViews();
        
        // Perform image analysis
        updateLoadingStatus('Detecting alignment and spacing issues...');
        console.log('Starting image analysis...');
        analysisResults = await analyzeImages(figmaImage, buildImage);
        console.log('Analysis results:', analysisResults);
        
        updateLoadingStatus('Generating difference markers...');
        // Display markers and results
        displayDifferenceMarkers(analysisResults);
        
        updateLoadingStatus('Generating report...');
        // Generate report
        generateReport(analysisResults);

        // Hide loading
        hideLoading();

    } catch (error) {
        console.error('Error during comparison:', error);
        console.error('Error stack:', error.stack);
        alert(`An error occurred during comparison: ${error.message}. Please check the console for details and try again.`);
        hideLoading();
    }
}

async function initializeComparisonViews() {
    // Initialize side-by-side view
    await initializeSideBySideView();
    
    // Initialize overlay view
    await initializeOverlayView();
}

async function initializeSideBySideView() {
    const figmaCanvas = document.getElementById('figma-canvas');
    const buildCanvas = document.getElementById('build-canvas');
    
    // Set canvas dimensions and draw images
    drawImageOnCanvas(figmaCanvas, figmaImage);
    drawImageOnCanvas(buildCanvas, buildImage);
    
    // Add pan and zoom functionality
    addPanZoomFunctionality(figmaCanvas);
    addPanZoomFunctionality(buildCanvas);
}

async function initializeOverlayView() {
    const overlayCanvas = document.getElementById('overlay-canvas');
    
    // Set canvas dimensions to match the larger image
    const maxWidth = Math.max(figmaImage.width, buildImage.width);
    const maxHeight = Math.max(figmaImage.height, buildImage.height);
    
    overlayCanvas.width = maxWidth;
    overlayCanvas.height = maxHeight;
    
    // Initialize with default values and draw
    redrawOverlay();
    
    // Add pan and zoom functionality
    addPanZoomFunctionality(overlayCanvas);
}

function drawImageOnCanvas(canvas, image) {
    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;
    
    // Set canvas dimensions to match container
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    // Calculate dimensions to fit image within canvas while maintaining aspect ratio
    const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    const x = (canvas.width - width) / 2;
    const y = (canvas.height - height) / 2;
    
    // Clear canvas and draw image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, x, y, width, height);
    
    // Store transform information for later use
    canvas._transform = { x, y, width, height, scale };
}

function addPanZoomFunctionality(canvas) {
    let isPanning = false;
    let startX, startY;
    let offsetX = 0, offsetY = 0;
    let scale = 1;
    
    canvas.addEventListener('mousedown', (e) => {
        isPanning = true;
        startX = e.clientX - offsetX;
        startY = e.clientY - offsetY;
        canvas.style.cursor = 'grabbing';
    });
    
    canvas.addEventListener('mousemove', (e) => {
        if (!isPanning) return;
        
        offsetX = e.clientX - startX;
        offsetY = e.clientY - startY;
        
        canvas.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
    });
    
    canvas.addEventListener('mouseup', () => {
        isPanning = false;
        canvas.style.cursor = 'grab';
    });
    
    canvas.addEventListener('mouseleave', () => {
        isPanning = false;
        canvas.style.cursor = 'grab';
    });
    
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        scale *= delta;
        scale = Math.max(0.5, Math.min(3, scale)); // Limit zoom range
        
        canvas.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
    });
}

function switchMode(mode) {
    // Update active mode button
    document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
    
    // Hide all views
    document.querySelectorAll('.comparison-view').forEach(view => view.classList.remove('active'));
    
    // Show selected view
    document.getElementById(`${mode}-view`).classList.add('active');
    
    currentMode = mode;
    
    // Refresh view if needed
    if (mode === 'overlay') {
        refreshOverlayView();
    }
}

function adjustOpacity(value) {
    document.getElementById('opacity-value').textContent = value + '%';
    redrawOverlay();
}

function adjustScale(value) {
    document.getElementById('scale-value').textContent = value + '%';
    redrawOverlay();
}

function adjustPosition() {
    const xOffset = document.getElementById('x-offset').value;
    const yOffset = document.getElementById('y-offset').value;
    
    document.getElementById('x-offset-value').textContent = xOffset + 'px';
    document.getElementById('y-offset-value').textContent = yOffset + 'px';
    
    redrawOverlay();
}

function redrawOverlay() {
    if (!figmaImage || !buildImage) return;
    
    const overlayCanvas = document.getElementById('overlay-canvas');
    const ctx = overlayCanvas.getContext('2d');
    
    // Get current control values
    const opacity = document.getElementById('opacity-slider').value / 100;
    const scale = document.getElementById('scale-slider').value / 100;
    const xOffset = parseInt(document.getElementById('x-offset').value);
    const yOffset = parseInt(document.getElementById('y-offset').value);
    
    // Clear canvas
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    
    // Draw build image (background) - always at full size
    ctx.globalAlpha = 1;
    ctx.drawImage(buildImage, 0, 0, overlayCanvas.width, overlayCanvas.height);
    
    // Calculate scaled dimensions and position for top image
    const scaledWidth = overlayCanvas.width * scale;
    const scaledHeight = overlayCanvas.height * scale;
    
    // Center the scaled image and apply offset
    const centerX = (overlayCanvas.width - scaledWidth) / 2 + xOffset;
    const centerY = (overlayCanvas.height - scaledHeight) / 2 + yOffset;
    
    // Draw figma image (top layer) with opacity, scale, and position
    ctx.globalAlpha = opacity;
    ctx.drawImage(figmaImage, centerX, centerY, scaledWidth, scaledHeight);
    
    // Reset alpha
    ctx.globalAlpha = 1;
}

function resetOverlay() {
    // Reset all sliders to default values
    document.getElementById('opacity-slider').value = 50;
    document.getElementById('scale-slider').value = 100;
    document.getElementById('x-offset').value = 0;
    document.getElementById('y-offset').value = 0;
    
    // Update display values
    document.getElementById('opacity-value').textContent = '50%';
    document.getElementById('scale-value').textContent = '100%';
    document.getElementById('x-offset-value').textContent = '0px';
    document.getElementById('y-offset-value').textContent = '0px';
    
    // Redraw overlay with default values
    redrawOverlay();
}

function swapLayers() {
    const overlayCanvas = document.getElementById('overlay-canvas');
    const ctx = overlayCanvas.getContext('2d');
    const opacitySlider = document.getElementById('opacity-slider');
    const opacity = opacitySlider.value / 100;
    
    // Clear and redraw with swapped layers
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    
    // Draw figma image (background)
    ctx.globalAlpha = 1;
    ctx.drawImage(figmaImage, 0, 0);
    
    // Draw build image with opacity
    ctx.globalAlpha = opacity;
    ctx.drawImage(buildImage, 0, 0);
    
    ctx.globalAlpha = 1;
}

function refreshOverlayView() {
    if (figmaImage && buildImage) {
        const opacitySlider = document.getElementById('opacity-slider');
        adjustOpacity(opacitySlider.value);
    }
}

function resetView() {
    // Reset all canvas transforms
    document.querySelectorAll('canvas').forEach(canvas => {
        canvas.style.transform = '';
    });
    
    // Reset overlay opacity
    const opacitySlider = document.getElementById('opacity-slider');
    opacitySlider.value = 50;
    document.getElementById('opacity-value').textContent = '50%';
    
    if (currentMode === 'overlay') {
        refreshOverlayView();
    }
}

function exportReport() {
    if (!analysisResults) {
        alert('No analysis results available to export.');
        return;
    }
    
    const reportData = generateReportData(analysisResults);
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `figma-build-comparison-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Utility functions
function showLoading(message) {
    const overlay = document.getElementById('loading-overlay');
    const status = document.getElementById('loading-status');
    status.textContent = message;
    overlay.style.display = 'flex';
}

function updateLoadingStatus(message) {
    const status = document.getElementById('loading-status');
    status.textContent = message;
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    overlay.style.display = 'none';
}

// Initialize image preview functionality
function initializeImagePreview() {
    // Add any additional preview functionality here
}

// Modal Functions
function showInfo() {
    document.getElementById('info-modal').style.display = 'flex';
}

function hideInfo() {
    document.getElementById('info-modal').style.display = 'none';
}

// Loading Screen Functions
function showLoading() {
    document.getElementById('loading-screen').style.display = 'flex';
}

function hideLoadingScreen() {
    document.getElementById('loading-screen').style.display = 'none';
}

// Drag and Drop Functions
function handleDragOver(event) {
    event.preventDefault();
    event.currentTarget.classList.add('drag-over');
}

function handleDragLeave(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');
}

function handleDrop(event, type) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (validateFile(file, type)) {
            loadImageFile(file, type);
        }
    }
}

// File Validation
function validateFile(file, type) {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    
    // Clear previous errors
    const errorElement = document.getElementById(`${type}-error`);
    errorElement.style.display = 'none';
    
    // Check file type
    if (!allowedTypes.includes(file.type)) {
        showError(`Please upload a PNG, JPG, or WebP image.`, type);
        return false;
    }
    
    // Check file size
    if (file.size > maxSize) {
        showError(`File size must be less than 10MB. Current size: ${formatFileSize(file.size)}`, type);
        return false;
    }
    
    return true;
}

// Enhanced Image Loading with File Info
function loadImageFile(file, type) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            // Store the image
            if (type === 'figma') {
                figmaImage = img;
            } else {
                buildImage = img;
            }
            
            // Update UI
            updateImagePreview(file, type, e.target.result);
            showSuccess(`Image loaded successfully!`, type);
            
            // Check if both images are loaded
            if (figmaImage && buildImage) {
                document.getElementById('compare-btn').disabled = false;
            }
        };
        
        img.onerror = function() {
            showError('Failed to load image. Please try a different file.', type);
        };
        
        img.src = e.target.result;
    };
    
    reader.onerror = function() {
        showError('Failed to read file. Please try again.', type);
    };
    
    reader.readAsDataURL(file);
}

// Update Image Preview with File Info
function updateImagePreview(file, type, src) {
    const preview = document.getElementById(`${type}-preview`);
    const img = document.getElementById(`${type}-image`);
    const filename = document.getElementById(`${type}-filename`);
    const filesize = document.getElementById(`${type}-size`);
    const uploadContent = preview.previousElementSibling;
    
    // Update image
    img.src = src;
    
    // Update file info
    filename.textContent = file.name;
    filesize.textContent = formatFileSize(file.size);
    
    // Show preview, hide upload content
    uploadContent.style.display = 'none';
    preview.style.display = 'block';
}

// Enhanced Remove Image Function
function removeImage(type) {
    const preview = document.getElementById(`${type}-preview`);
    const uploadContent = preview.previousElementSibling;
    const input = document.getElementById(`${type}-input`);
    
    // Clear the image
    if (type === 'figma') {
        figmaImage = null;
    } else {
        buildImage = null;
    }
    
    // Reset UI
    preview.style.display = 'none';
    uploadContent.style.display = 'block';
    input.value = '';
    
    // Clear any messages
    hideError(type);
    hideSuccess(type);
    
    // Disable compare button if needed
    if (!figmaImage || !buildImage) {
        document.getElementById('compare-btn').disabled = true;
    }
    
    // Hide comparison results
    document.getElementById('comparison-section').style.display = 'none';
}

// Error and Success Message Functions
function showError(message, type) {
    const errorElement = document.getElementById(`${type}-error`);
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function hideError(type) {
    const errorElement = document.getElementById(`${type}-error`);
    errorElement.style.display = 'none';
}

function showSuccess(message, type) {
    const errorElement = document.getElementById(`${type}-error`);
    errorElement.textContent = message;
    errorElement.className = 'success-message';
    errorElement.style.display = 'block';
    
    // Hide success message after 3 seconds
    setTimeout(() => {
        hideSuccess(type);
    }, 3000);
}

function hideSuccess(type) {
    const errorElement = document.getElementById(`${type}-error`);
    errorElement.style.display = 'none';
    errorElement.className = 'error-message';
}

// Utility Functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Enhanced Compare Function with Loading
async function enhancedStartComparison() {
    if (!figmaImage || !buildImage) {
        alert('Please upload both images before starting comparison.');
        return;
    }
    
    try {
        showLoading();
        
        // Small delay to show loading screen
        await new Promise(resolve => setTimeout(resolve, 500));
        
        await startComparison();
        
        hideLoadingScreen();
    } catch (error) {
        console.error('Comparison failed:', error);
        hideLoadingScreen();
        alert('Comparison failed. Please try again.');
    }
}

// Initialize enhanced functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Update file inputs to use new validation
    document.getElementById('figma-input').addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            if (validateFile(file, 'figma')) {
                loadImageFile(file, 'figma');
            }
        }
    });
    
    document.getElementById('build-input').addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            if (validateFile(file, 'build')) {
                loadImageFile(file, 'build');
            }
        }
    });
    
    // Update compare button to use enhanced function
    const compareBtn = document.getElementById('compare-btn');
    if (compareBtn) {
        compareBtn.onclick = enhancedStartComparison;
    }
    
    // Close modal when clicking outside
    document.getElementById('info-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            hideInfo();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            hideInfo();
        }
    });
});