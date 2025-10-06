// Image Analysis Engine for Figma vs Build Comparison

// Main analysis function
async function analyzeImages(figmaImage, buildImage) {
    const results = {
        differences: [],
        statistics: {
            totalIssues: 0,
            criticalIssues: 0,
            majorIssues: 0,
            minorIssues: 0
        },
        colorAnalysis: {},
        alignmentIssues: [],
        spacingIssues: [],
        typographyIssues: []
    };

    try {
        // Create canvas elements for analysis
        const figmaCanvas = createAnalysisCanvas(figmaImage);
        const buildCanvas = createAnalysisCanvas(buildImage);
        
        // Get image data for pixel-level analysis
        const figmaImageData = getImageData(figmaCanvas, figmaImage);
        const buildImageData = getImageData(buildCanvas, buildImage);

        // Perform different types of analysis
        const colorDifferences = await analyzeColorDifferences(figmaImageData, buildImageData);
        const structuralDifferences = await analyzeStructuralDifferences(figmaImageData, buildImageData);
        const alignmentDifferences = await analyzeAlignment(figmaImageData, buildImageData);
        const spacingDifferences = await analyzeSpacing(figmaImageData, buildImageData);

        // Combine all differences
        results.differences = [
            ...colorDifferences,
            ...structuralDifferences,
            ...alignmentDifferences,
            ...spacingDifferences
        ];

        // Calculate statistics
        results.statistics = calculateStatistics(results.differences);
        
        // Categorize issues
        results.colorAnalysis = categorizeColorIssues(colorDifferences);
        results.alignmentIssues = alignmentDifferences;
        results.spacingIssues = spacingDifferences;

        return results;

    } catch (error) {
        console.error('Error during image analysis:', error);
        throw error;
    }
}

// Create a canvas for analysis
function createAnalysisCanvas(image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    
    return canvas;
}

// Get image data from canvas
function getImageData(canvas, image) {
    const ctx = canvas.getContext('2d');
    return {
        canvas: canvas,
        context: ctx,
        data: ctx.getImageData(0, 0, canvas.width, canvas.height),
        width: canvas.width,
        height: canvas.height
    };
}

// Analyze color differences between images with improved algorithm
async function analyzeColorDifferences(figmaData, buildData) {
    const differences = [];
    
    // Use a smarter approach - look for meaningful UI elements first
    const figmaElements = detectUIElements(figmaData);
    const buildElements = detectUIElements(buildData);
    
    // Compare elements rather than raw pixels
    for (const figmaElement of figmaElements) {
        const matchingBuildElement = findBestElementMatch(figmaElement, buildElements);
        
        if (matchingBuildElement) {
            const colorDiff = compareElementColors(figmaElement, matchingBuildElement, figmaData, buildData);
            
            if (colorDiff.isDifferent) {
                differences.push({
                    type: 'color',
                    severity: colorDiff.severity,
                    x: figmaElement.bounds.x,
                    y: figmaElement.bounds.y,
                    width: figmaElement.bounds.width,
                    height: figmaElement.bounds.height,
                    description: `UI element color mismatch: ${colorDiff.description}`,
                    details: colorDiff.details,
                    category: 'color'
                });
            }
        }
    }
    
    return differences;
}

// Check if color difference is significant in area
async function checkSignificantColorDifference(figmaData, buildData, centerX, centerY, figmaColor, buildColor, radius) {
    let significantPixels = 0;
    let totalPixels = 0;
    
    for (let dy = -radius; dy <= radius; dy += 5) {
        for (let dx = -radius; dx <= radius; dx += 5) {
            const x = centerX + dx;
            const y = centerY + dy;
            
            if (x >= 0 && x < figmaData.width && y >= 0 && y < figmaData.height) {
                const figmaPixel = getPixelColor(figmaData.data, x, y, figmaData.width);
                const buildPixel = getPixelColor(buildData.data, x, y, buildData.width);
                
                const diff = calculateColorDifference(figmaPixel, buildPixel);
                if (diff > 20) {
                    significantPixels++;
                }
                totalPixels++;
            }
        }
    }
    
    return significantPixels / totalPixels > 0.3; // 30% of pixels must be different
}

// Merge nearby color differences to avoid noise
function mergeNearbyColorDifferences(differences) {
    const merged = [];
    const processed = new Set();
    
    for (let i = 0; i < differences.length; i++) {
        if (processed.has(i)) continue;
        
        const current = differences[i];
        const group = [current];
        processed.add(i);
        
        // Find nearby differences
        for (let j = i + 1; j < differences.length; j++) {
            if (processed.has(j)) continue;
            
            const other = differences[j];
            const distance = Math.sqrt(
                Math.pow(current.x - other.x, 2) + 
                Math.pow(current.y - other.y, 2)
            );
            
            if (distance < 50) { // Within 50 pixels
                group.push(other);
                processed.add(j);
            }
        }
        
        // Create merged difference
        if (group.length > 1) {
            const bounds = calculateGroupBounds(group);
            merged.push({
                type: 'color',
                severity: determineSeverity(group),
                x: bounds.x,
                y: bounds.y,
                width: bounds.width,
                height: bounds.height,
                description: `Color differences detected (${group.length} areas)`,
                details: {
                    groupedDifferences: group,
                    averageDifference: group.reduce((sum, d) => sum + d.details.difference, 0) / group.length
                },
                category: 'color'
            });
        } else {
            merged.push(current);
        }
    }
    
    return merged;
}

// Analyze structural differences (shapes, boundaries)
async function analyzeStructuralDifferences(figmaData, buildData) {
    const differences = [];
    
    // Edge detection
    const figmaEdges = detectEdges(figmaData);
    const buildEdges = detectEdges(buildData);
    
    // Compare edges
    const edgeDifferences = compareEdges(figmaEdges, buildEdges);
    
    return edgeDifferences.map(diff => ({
        type: 'structural',
        severity: 'major',
        x: diff.x,
        y: diff.y,
        width: diff.width || 20,
        height: diff.height || 20,
        description: `Structural difference: ${diff.type}`,
        details: diff,
        category: 'alignment'
    }));
}

// Simple edge detection using Sobel operator
function detectEdges(imageData) {
    const edges = [];
    const data = imageData.data.data;
    const width = imageData.width;
    const height = imageData.height;
    
    // Sobel kernels
    const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
    const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
    
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            let gx = 0, gy = 0;
            
            for (let ky = -1; ky <= 1; ky++) {
                for (let kx = -1; kx <= 1; kx++) {
                    const idx = ((y + ky) * width + (x + kx)) * 4;
                    const gray = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                    
                    gx += gray * sobelX[ky + 1][kx + 1];
                    gy += gray * sobelY[ky + 1][kx + 1];
                }
            }
            
            const magnitude = Math.sqrt(gx * gx + gy * gy);
            
            if (magnitude > 100) { // Edge threshold
                edges.push({ x, y, magnitude });
            }
        }
    }
    
    return edges;
}

// Compare edge maps
function compareEdges(figmaEdges, buildEdges) {
    const differences = [];
    const tolerance = 10;
    
    // Find edges in figma that don't have corresponding edges in build
    for (const figmaEdge of figmaEdges) {
        const hasCorresponding = buildEdges.some(buildEdge => 
            Math.abs(figmaEdge.x - buildEdge.x) < tolerance &&
            Math.abs(figmaEdge.y - buildEdge.y) < tolerance
        );
        
        if (!hasCorresponding) {
            differences.push({
                type: 'missing_edge',
                x: figmaEdge.x,
                y: figmaEdge.y,
                magnitude: figmaEdge.magnitude
            });
        }
    }
    
    return differences;
}

// Analyze alignment issues
async function analyzeAlignment(figmaData, buildData) {
    const differences = [];
    
    // Detect potential UI elements using connected components
    const figmaComponents = detectUIComponents(figmaData);
    const buildComponents = detectUIComponents(buildData);
    
    // Compare component positions
    for (const figmaComp of figmaComponents) {
        const matchingBuild = findBestMatch(figmaComp, buildComponents);
        
        if (matchingBuild) {
            const xDiff = Math.abs(figmaComp.centerX - matchingBuild.centerX);
            const yDiff = Math.abs(figmaComp.centerY - matchingBuild.centerY);
            
            if (xDiff > 5 || yDiff > 5) { // More than 5px difference
                differences.push({
                    type: 'alignment',
                    severity: (xDiff > 15 || yDiff > 15) ? 'major' : 'minor',
                    x: Math.min(figmaComp.x, matchingBuild.x),
                    y: Math.min(figmaComp.y, matchingBuild.y),
                    width: Math.max(figmaComp.width, matchingBuild.width),
                    height: Math.max(figmaComp.height, matchingBuild.height),
                    description: `Element misaligned by ${Math.round(xDiff)}px horizontally, ${Math.round(yDiff)}px vertically`,
                    details: {
                        figmaPosition: { x: figmaComp.centerX, y: figmaComp.centerY },
                        buildPosition: { x: matchingBuild.centerX, y: matchingBuild.centerY },
                        offset: { x: xDiff, y: yDiff }
                    },
                    category: 'alignment'
                });
            }
        }
    }
    
    return differences;
}

// Improved UI element detection using multiple techniques
function detectUIElements(imageData) {
    const elements = [];
    const data = imageData.data.data;
    const width = imageData.width;
    const height = imageData.height;
    
    // Method 1: Detect rectangular regions with consistent colors (buttons, cards, etc.)
    const rectangularElements = detectRectangularElements(imageData);
    elements.push(...rectangularElements);
    
    // Method 2: Detect text-like regions using edge density
    const textElements = detectTextRegions(imageData);
    elements.push(...textElements);
    
    // Method 3: Detect UI containers using color boundaries
    const containerElements = detectContainers(imageData);
    elements.push(...containerElements);
    
    // Filter and merge overlapping elements
    return filterAndMergeElements(elements);
}

// Detect rectangular UI elements like buttons, cards, input fields
function detectRectangularElements(imageData) {
    const elements = [];
    const data = imageData.data.data;
    const width = imageData.width;
    const height = imageData.height;
    
    // Sample the image in a grid pattern to find consistent color regions
    const gridSize = 20;
    
    for (let y = 0; y < height - gridSize; y += gridSize) {
        for (let x = 0; x < width - gridSize; x += gridSize) {
            const region = analyzeRegion(imageData, x, y, gridSize, gridSize);
            
            if (region.isUIElement) {
                elements.push({
                    type: 'rectangular',
                    bounds: { x, y, width: gridSize, height: gridSize },
                    color: region.dominantColor,
                    confidence: region.confidence
                });
            }
        }
    }
    
    return elements;
}

// Analyze a region to determine if it's likely a UI element
function analyzeRegion(imageData, startX, startY, regionWidth, regionHeight) {
    const data = imageData.data.data;
    const width = imageData.width;
    const colors = new Map();
    let totalPixels = 0;
    let edgePixels = 0;
    
    for (let y = startY; y < startY + regionHeight && y < imageData.height; y++) {
        for (let x = startX; x < startX + regionWidth && x < width; x++) {
            const idx = (y * width + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            
            if (a > 10) { // Not transparent
                totalPixels++;
                
                // Group similar colors
                const colorKey = `${Math.floor(r/20)*20}-${Math.floor(g/20)*20}-${Math.floor(b/20)*20}`;
                colors.set(colorKey, (colors.get(colorKey) || 0) + 1);
                
                // Check if it's an edge pixel (simplified edge detection)
                if (x === startX || x === startX + regionWidth - 1 || 
                    y === startY || y === startY + regionHeight - 1) {
                    edgePixels++;
                }
            }
        }
    }
    
    // Determine if this looks like a UI element
    const colorCount = colors.size;
    const dominantColorCount = Math.max(...colors.values());
    const colorConsistency = dominantColorCount / totalPixels;
    
    // UI elements typically have:
    // - Consistent color (high colorConsistency)
    // - Not too many different colors
    // - Sufficient size
    const isUIElement = colorConsistency > 0.7 && colorCount < 5 && totalPixels > 100;
    
    return {
        isUIElement,
        dominantColor: getDominantColor(colors),
        confidence: colorConsistency,
        colorCount,
        totalPixels
    };
}

// Get the dominant color from a color map
function getDominantColor(colors) {
    let maxCount = 0;
    let dominantColor = null;
    
    for (const [color, count] of colors) {
        if (count > maxCount) {
            maxCount = count;
            dominantColor = color;
        }
    }
    
    return dominantColor;
}

// Detect text regions using edge density
function detectTextRegions(imageData) {
    const elements = [];
    // This is a simplified text detection - in a full implementation,
    // you'd use more sophisticated OCR-like techniques
    
    const edges = detectEdges(imageData);
    const textRegions = groupEdgesIntoTextRegions(edges);
    
    for (const region of textRegions) {
        elements.push({
            type: 'text',
            bounds: region.bounds,
            confidence: region.confidence
        });
    }
    
    return elements;
}

// Group edges that might represent text
function groupEdgesIntoTextRegions(edges) {
    const regions = [];
    const processed = new Set();
    
    for (let i = 0; i < edges.length; i++) {
        if (processed.has(i)) continue;
        
        const edge = edges[i];
        const group = [edge];
        processed.add(i);
        
        // Find nearby edges that might be part of the same text
        for (let j = i + 1; j < edges.length; j++) {
            if (processed.has(j)) continue;
            
            const otherEdge = edges[j];
            const distance = Math.sqrt(
                Math.pow(edge.x - otherEdge.x, 2) + 
                Math.pow(edge.y - otherEdge.y, 2)
            );
            
            if (distance < 30) { // Text characters are usually close together
                group.push(otherEdge);
                processed.add(j);
            }
        }
        
        if (group.length > 10) { // Minimum edges for text
            const bounds = calculateGroupBounds(group.map(e => ({x: e.x, y: e.y, width: 1, height: 1})));
            regions.push({
                bounds,
                confidence: Math.min(group.length / 50, 1) // More edges = higher confidence
            });
        }
    }
    
    return regions;
}

// Detect container elements using color boundaries
function detectContainers(imageData) {
    const elements = [];
    // Simplified container detection - look for large regions with borders
    
    const regions = findLargeColorRegions(imageData);
    
    for (const region of regions) {
        if (region.area > 5000 && region.hasDefinedBoundaries) { // Large enough to be a container
            elements.push({
                type: 'container',
                bounds: region.bounds,
                color: region.color,
                confidence: region.confidence
            });
        }
    }
    
    return elements;
}

// Find large regions of consistent color
function findLargeColorRegions(imageData) {
    // This is a simplified implementation
    // In practice, you'd use more sophisticated region growing algorithms
    return [];
}

// Filter overlapping elements and merge similar ones
function filterAndMergeElements(elements) {
    const filtered = [];
    
    for (const element of elements) {
        let shouldAdd = true;
        
        // Check if this element overlaps significantly with an existing one
        for (const existing of filtered) {
            const overlap = calculateOverlap(element.bounds, existing.bounds);
            
            if (overlap > 0.7) { // 70% overlap
                // Keep the one with higher confidence
                if (element.confidence > existing.confidence) {
                    const index = filtered.indexOf(existing);
                    filtered[index] = element;
                }
                shouldAdd = false;
                break;
            }
        }
        
        if (shouldAdd) {
            filtered.push(element);
        }
    }
    
    return filtered;
}

// Calculate overlap between two rectangles
function calculateOverlap(rect1, rect2) {
    const x1 = Math.max(rect1.x, rect2.x);
    const y1 = Math.max(rect1.y, rect2.y);
    const x2 = Math.min(rect1.x + rect1.width, rect2.x + rect2.width);
    const y2 = Math.min(rect1.y + rect1.height, rect2.y + rect2.height);
    
    if (x1 < x2 && y1 < y2) {
        const overlapArea = (x2 - x1) * (y2 - y1);
        const rect1Area = rect1.width * rect1.height;
        const rect2Area = rect2.width * rect2.height;
        return overlapArea / Math.min(rect1Area, rect2Area);
    }
    
    return 0;
}

// Flood fill algorithm for connected component detection
function floodFill(binary, visited, startX, startY, width, height) {
    const stack = [{x: startX, y: startY}];
    const component = {
        pixels: [],
        minX: startX,
        maxX: startX,
        minY: startY,
        maxY: startY
    };
    
    while (stack.length > 0) {
        const {x, y} = stack.pop();
        const idx = y * width + x;
        
        if (x < 0 || x >= width || y < 0 || y >= height || 
            visited[idx] || binary[idx] === 0) {
            continue;
        }
        
        visited[idx] = true;
        component.pixels.push({x, y});
        
        // Update bounds
        component.minX = Math.min(component.minX, x);
        component.maxX = Math.max(component.maxX, x);
        component.minY = Math.min(component.minY, y);
        component.maxY = Math.max(component.maxY, y);
        
        // Add neighbors
        stack.push({x: x + 1, y}, {x: x - 1, y}, {x, y: y + 1}, {x, y: y - 1});
    }
    
    return component;
}

// Find best matching component
function findBestMatch(component, candidates) {
    let bestMatch = null;
    let bestScore = 0;
    
    for (const candidate of candidates) {
        const score = calculateMatchScore(component, candidate);
        
        if (score > bestScore && score > 0.5) { // Minimum similarity threshold
            bestScore = score;
            bestMatch = candidate;
        }
    }
    
    return bestMatch;
}

// Calculate similarity score between components
function calculateMatchScore(comp1, comp2) {
    const sizeScore = Math.min(comp1.pixelCount, comp2.pixelCount) / 
                     Math.max(comp1.pixelCount, comp2.pixelCount);
    
    const aspectRatio1 = comp1.width / comp1.height;
    const aspectRatio2 = comp2.width / comp2.height;
    const aspectScore = Math.min(aspectRatio1, aspectRatio2) / 
                       Math.max(aspectRatio1, aspectRatio2);
    
    const distance = Math.sqrt(
        Math.pow(comp1.centerX - comp2.centerX, 2) + 
        Math.pow(comp1.centerY - comp2.centerY, 2)
    );
    const maxDistance = Math.sqrt(comp1.width * comp1.width + comp1.height * comp1.height);
    const proximityScore = Math.max(0, 1 - distance / maxDistance);
    
    return (sizeScore * 0.4 + aspectScore * 0.3 + proximityScore * 0.3);
}

// Analyze spacing issues
async function analyzeSpacing(figmaData, buildData) {
    const differences = [];
    
    // This is a simplified spacing analysis
    // In a real implementation, you'd want more sophisticated algorithms
    
    const figmaComponents = detectUIComponents(figmaData);
    const buildComponents = detectUIComponents(buildData);
    
    // Compare spacing between components
    for (let i = 0; i < figmaComponents.length; i++) {
        for (let j = i + 1; j < figmaComponents.length; j++) {
            const figmaSpacing = calculateSpacing(figmaComponents[i], figmaComponents[j]);
            
            // Find corresponding components in build
            const buildComp1 = findBestMatch(figmaComponents[i], buildComponents);
            const buildComp2 = findBestMatch(figmaComponents[j], buildComponents);
            
            if (buildComp1 && buildComp2) {
                const buildSpacing = calculateSpacing(buildComp1, buildComp2);
                const spacingDiff = Math.abs(figmaSpacing - buildSpacing);
                
                if (spacingDiff > 10) { // More than 10px difference
                    differences.push({
                        type: 'spacing',
                        severity: spacingDiff > 30 ? 'major' : 'minor',
                        x: Math.min(figmaComponents[i].x, figmaComponents[j].x),
                        y: Math.min(figmaComponents[i].y, figmaComponents[j].y),
                        width: Math.abs(figmaComponents[i].centerX - figmaComponents[j].centerX),
                        height: Math.abs(figmaComponents[i].centerY - figmaComponents[j].centerY),
                        description: `Spacing difference: ${Math.round(spacingDiff)}px (expected: ${Math.round(figmaSpacing)}px, actual: ${Math.round(buildSpacing)}px)`,
                        details: {
                            expectedSpacing: figmaSpacing,
                            actualSpacing: buildSpacing,
                            difference: spacingDiff
                        },
                        category: 'spacing'
                    });
                }
            }
        }
    }
    
    return differences;
}

// Calculate spacing between two components
function calculateSpacing(comp1, comp2) {
    const dx = Math.abs(comp1.centerX - comp2.centerX) - (comp1.width + comp2.width) / 2;
    const dy = Math.abs(comp1.centerY - comp2.centerY) - (comp1.height + comp2.height) / 2;
    
    return Math.max(0, Math.min(dx, dy)); // Minimum spacing
}

// Utility functions
function getPixelColor(imageData, x, y, width) {
    const index = (y * width + x) * 4;
    return {
        r: imageData[index],
        g: imageData[index + 1],
        b: imageData[index + 2],
        a: imageData[index + 3]
    };
}

function calculateColorDifference(color1, color2) {
    const dr = color1.r - color2.r;
    const dg = color1.g - color2.g;
    const db = color1.b - color2.b;
    
    return Math.sqrt(dr * dr + dg * dg + db * db);
}

function rgbToHex(color) {
    return "#" + 
        color.r.toString(16).padStart(2, '0') + 
        color.g.toString(16).padStart(2, '0') + 
        color.b.toString(16).padStart(2, '0');
}

function calculateGroupBounds(group) {
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;
    
    for (const item of group) {
        minX = Math.min(minX, item.x);
        minY = Math.min(minY, item.y);
        maxX = Math.max(maxX, item.x + item.width);
        maxY = Math.max(maxY, item.y + item.height);
    }
    
    return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
    };
}

function determineSeverity(group) {
    const severities = group.map(item => item.severity);
    
    if (severities.includes('critical')) return 'critical';
    if (severities.includes('major')) return 'major';
    return 'minor';
}

function calculateStatistics(differences) {
    const stats = {
        totalIssues: differences.length,
        criticalIssues: 0,
        majorIssues: 0,
        minorIssues: 0
    };
    
    differences.forEach(diff => {
        switch (diff.severity) {
            case 'critical':
                stats.criticalIssues++;
                break;
            case 'major':
                stats.majorIssues++;
                break;
            case 'minor':
                stats.minorIssues++;
                break;
        }
    });
    
    return stats;
}

function categorizeColorIssues(colorDifferences) {
    return {
        totalColorIssues: colorDifferences.length,
        averageDifference: colorDifferences.reduce((sum, diff) => 
            sum + (diff.details?.difference || 0), 0) / colorDifferences.length || 0,
        mostCommonIssues: colorDifferences.slice(0, 5) // Top 5 issues
    };
}

// Find best matching element between figma and build
function findBestElementMatch(figmaElement, buildElements) {
    let bestMatch = null;
    let bestScore = 0;
    
    for (const buildElement of buildElements) {
        const score = calculateElementSimilarity(figmaElement, buildElement);
        
        if (score > bestScore && score > 0.3) { // Minimum similarity threshold
            bestScore = score;
            bestMatch = buildElement;
        }
    }
    
    return bestMatch;
}

// Calculate similarity between two UI elements
function calculateElementSimilarity(element1, element2) {
    // Size similarity
    const sizeScore = Math.min(element1.bounds.width * element1.bounds.height, 
                              element2.bounds.width * element2.bounds.height) /
                     Math.max(element1.bounds.width * element1.bounds.height, 
                              element2.bounds.width * element2.bounds.height);
    
    // Position similarity (relative to image size)
    const positionDistance = Math.sqrt(
        Math.pow(element1.bounds.x - element2.bounds.x, 2) + 
        Math.pow(element1.bounds.y - element2.bounds.y, 2)
    );
    const maxDistance = 200; // Maximum reasonable distance for same element
    const positionScore = Math.max(0, 1 - positionDistance / maxDistance);
    
    // Type similarity
    const typeScore = element1.type === element2.type ? 1 : 0.5;
    
    // Combined score
    return (sizeScore * 0.4 + positionScore * 0.4 + typeScore * 0.2);
}

// Compare colors between two matched elements
function compareElementColors(figmaElement, buildElement, figmaData, buildData) {
    const figmaColor = extractElementColor(figmaElement, figmaData);
    const buildColor = extractElementColor(buildElement, buildData);
    
    const colorDiff = calculateColorDifference(figmaColor, buildColor);
    
    return {
        isDifferent: colorDiff > 30, // Threshold for noticeable difference
        severity: colorDiff > 80 ? 'critical' : colorDiff > 50 ? 'major' : 'minor',
        description: `Expected ${rgbToHex(figmaColor)}, got ${rgbToHex(buildColor)}`,
        details: {
            figmaColor,
            buildColor,
            difference: colorDiff
        }
    };
}

// Extract representative color from an element
function extractElementColor(element, imageData) {
    const data = imageData.data.data;
    const width = imageData.width;
    
    let r = 0, g = 0, b = 0, count = 0;
    
    // Sample pixels from the element area
    for (let y = element.bounds.y; y < element.bounds.y + element.bounds.height && y < imageData.height; y += 2) {
        for (let x = element.bounds.x; x < element.bounds.x + element.bounds.width && x < width; x += 2) {
            const idx = (y * width + x) * 4;
            if (data[idx + 3] > 10) { // Not transparent
                r += data[idx];
                g += data[idx + 1];
                b += data[idx + 2];
                count++;
            }
        }
    }
    
    if (count > 0) {
        return {
            r: Math.round(r / count),
            g: Math.round(g / count),
            b: Math.round(b / count),
            a: 255
        };
    }
    
    return { r: 0, g: 0, b: 0, a: 0 };
}