// State management
let releaseNotes = [];
let filteredNotes = [];
let currentFilter = 'all';
let searchQuery = '';
let currentSort = 'newest';

// Elements
const elements = {
    themeToggle: document.getElementById('theme-toggle'),
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    filterPills: document.querySelectorAll('.filter-pill'),
    sortSelect: document.getElementById('sort-select'),
    statusBanner: document.getElementById('status-banner'),
    statusText: document.getElementById('status-text'),
    syncTime: document.getElementById('sync-time'),
    loadingSpinner: document.getElementById('loading-spinner'),
    skeletonGrid: document.getElementById('skeleton-grid'),
    emptyState: document.getElementById('empty-state'),
    notesGrid: document.getElementById('notes-grid'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),
    
    // Stats elements
    statTotal: document.getElementById('stat-total'),
    statFeatures: document.getElementById('stat-features'),
    statChanges: document.getElementById('stat-changes'),
    statIssues: document.getElementById('stat-issues'),
    statDeprecations: document.getElementById('stat-deprecations'),
    statCards: document.querySelectorAll('.stat-card')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadReleaseNotes();
    setupEventListeners();
});

// Theme Logic
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        document.body.classList.remove('dark-theme');
        elements.themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        elements.themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
}

function toggleTheme() {
    const isLight = document.body.classList.toggle('light-theme');
    document.body.classList.toggle('dark-theme', !isLight);
    
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    elements.themeToggle.innerHTML = isLight 
        ? '<i class="fa-solid fa-sun"></i>' 
        : '<i class="fa-solid fa-moon"></i>';
}

// Event Listeners Setup
function setupEventListeners() {
    // Theme Toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Refresh Button
    elements.refreshBtn.addEventListener('click', refreshReleaseNotes);
    
    // Search Input
    elements.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        elements.searchClear.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndSort();
    });
    
    // Clear Search Button
    elements.searchClear.addEventListener('click', () => {
        elements.searchInput.value = '';
        searchQuery = '';
        elements.searchClear.style.display = 'none';
        applyFiltersAndSort();
    });
    
    // Filter Pills
    elements.filterPills.forEach(pill => {
        pill.addEventListener('click', () => {
            elements.filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentFilter = pill.getAttribute('data-filter');
            applyFiltersAndSort();
        });
    });
    
    // Stat Cards (Quick Filter Shortcuts)
    elements.statCards.forEach(card => {
        const handleCardFilter = () => {
            const filterType = card.getAttribute('data-filter');
            // Find and activate the matching filter pill
            elements.filterPills.forEach(pill => {
                if (pill.getAttribute('data-filter') === filterType) {
                    pill.click();
                    // Scroll control-panel into view smoothly
                    document.querySelector('.control-panel').scrollIntoView({ behavior: 'smooth' });
                }
            });
        };

        card.addEventListener('click', handleCardFilter);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault(); // Prevent page scrolling when spacebar is pressed
                handleCardFilter();
            }
        });
    });

    // Sort Select
    elements.sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        applyFiltersAndSort();
    });
    
    // Reset Filters button (on empty state)
    elements.clearFiltersBtn.addEventListener('click', resetFilters);
}

// Reset Filters
function resetFilters() {
    elements.searchInput.value = '';
    searchQuery = '';
    elements.searchClear.style.display = 'none';
    
    // Set filter pill back to "all"
    elements.filterPills.forEach(pill => {
        if (pill.getAttribute('data-filter') === 'all') {
            pill.classList.add('active');
        } else {
            pill.classList.remove('active');
        }
    });
    currentFilter = 'all';
    
    applyFiltersAndSort();
}

// API interaction: Fetch data
async function loadReleaseNotes() {
    showLoading(true);
    try {
        const response = await fetch('/api/release-notes');
        if (!response.ok) throw new Error('Network response was not ok');
        
        const result = await response.json();
        releaseNotes = result.data || [];
        
        updateStats();
        applyFiltersAndSort();
        showStatusBanner(`Loaded ${releaseNotes.length} notes.`, result.last_updated);
    } catch (error) {
        console.error('Error loading release notes:', error);
        showStatusBanner('Failed to fetch release notes from server.', null, true);
        showEmptyState(true);
    } finally {
        showLoading(false);
    }
}

// API interaction: Refresh data
async function refreshReleaseNotes() {
    if (elements.refreshIcon.classList.contains('spinning')) return;
    
    // Visual indicators
    elements.refreshIcon.classList.add('spinning');
    elements.refreshBtn.disabled = true;
    showLoading(true);
    
    try {
        const response = await fetch('/api/refresh', { method: 'POST' });
        if (!response.ok) throw new Error('Refresh request failed');
        
        const result = await response.json();
        releaseNotes = result.data || [];
        
        updateStats();
        applyFiltersAndSort();
        showStatusBanner('Refreshed feed from Google Cloud!', result.last_updated);
    } catch (error) {
        console.error('Error refreshing release notes:', error);
        showStatusBanner('Failed to refresh feed. Showing cached data.', null, true);
    } finally {
        elements.refreshIcon.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
        showLoading(false);
    }
}

// UI Controllers
function showLoading(isLoading) {
    if (isLoading) {
        elements.loadingSpinner.style.display = 'flex';
        elements.skeletonGrid.style.display = 'grid';
        elements.notesGrid.style.display = 'none';
        elements.emptyState.style.display = 'none';
    } else {
        elements.loadingSpinner.style.display = 'none';
        elements.skeletonGrid.style.display = 'none';
    }
}

function showEmptyState(isEmpty) {
    if (isEmpty) {
        elements.notesGrid.style.display = 'none';
        elements.emptyState.style.display = 'flex';
    } else {
        elements.notesGrid.style.display = 'grid';
        elements.emptyState.style.display = 'none';
    }
}

function showStatusBanner(text, lastUpdatedIso, isError = false) {
    elements.statusBanner.style.display = 'flex';
    elements.statusText.textContent = text;
    
    if (isError) {
        elements.statusBanner.classList.add('error-banner');
        elements.syncTime.textContent = '';
    } else {
        elements.statusBanner.classList.remove('error-banner');
        if (lastUpdatedIso) {
            const date = new Date(lastUpdatedIso);
            elements.syncTime.textContent = `Last sync: ${date.toLocaleTimeString()} (${date.toLocaleDateString()})`;
        } else {
            elements.syncTime.textContent = '';
        }
    }
    
    // Auto fade status banner after 5 seconds if not an error
    if (!isError) {
        setTimeout(() => {
            elements.statusBanner.style.opacity = '0';
            elements.statusBanner.style.transition = 'opacity 1s ease';
            setTimeout(() => {
                elements.statusBanner.style.display = 'none';
                elements.statusBanner.style.opacity = '1';
                elements.statusBanner.style.transition = 'none';
            }, 1000);
        }, 5000);
    }
}

// Compute Statistics
function updateStats() {
    if (!releaseNotes || releaseNotes.length === 0) return;
    
    const totals = {
        all: releaseNotes.length,
        feature: 0,
        change: 0,
        issue: 0,
        deprecation: 0
    };
    
    releaseNotes.forEach(note => {
        const type = note.type.toLowerCase();
        if (type.includes('feature')) totals.feature++;
        else if (type.includes('change')) totals.change++;
        else if (type.includes('issue')) totals.issue++;
        else if (type.includes('deprecation') || type.includes('deprecated')) totals.deprecation++;
    });
    
    elements.statTotal.textContent = totals.all;
    elements.statFeatures.textContent = totals.feature;
    elements.statChanges.textContent = totals.change;
    elements.statIssues.textContent = totals.issue;
    elements.statDeprecations.textContent = totals.deprecation;
}

// Apply Filters (Search + Type) and Sort
function applyFiltersAndSort() {
    filteredNotes = releaseNotes.filter(note => {
        // 1. Filter by category pill
        let typeMatches = true;
        if (currentFilter !== 'all') {
            const noteType = note.type.toLowerCase();
            if (currentFilter === 'general') {
                // Check if it doesn't match standard categories
                typeMatches = !noteType.includes('feature') && 
                              !noteType.includes('change') && 
                              !noteType.includes('issue') && 
                              !noteType.includes('deprecation') && 
                              !noteType.includes('deprecated');
            } else {
                typeMatches = noteType.includes(currentFilter);
            }
        }
        
        // 2. Filter by search query
        let searchMatches = true;
        if (searchQuery) {
            const titleMatch = note.date.toLowerCase().includes(searchQuery);
            const typeMatch = note.type.toLowerCase().includes(searchQuery);
            const descMatch = note.description.toLowerCase().includes(searchQuery);
            searchMatches = titleMatch || typeMatch || descMatch;
        }
        
        return typeMatches && searchMatches;
    });
    
    // Sort
    filteredNotes.sort((a, b) => {
        const dateA = new Date(a.updated || a.date);
        const dateB = new Date(b.updated || b.date);
        return currentSort === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    renderNotesGrid();
}

// Render Notes Cards
function renderNotesGrid() {
    elements.notesGrid.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        showEmptyState(true);
        return;
    }
    
    showEmptyState(false);
    
    filteredNotes.forEach(note => {
        const card = createNoteCard(note);
        elements.notesGrid.appendChild(card);
    });
}

// Create single note card DOM
function createNoteCard(note) {
    const card = document.createElement('article');
    
    // Determine card category class
    let categoryClass = 'general';
    const noteType = note.type.toLowerCase();
    if (noteType.includes('feature')) categoryClass = 'feature';
    else if (noteType.includes('change')) categoryClass = 'change';
    else if (noteType.includes('issue')) categoryClass = 'issue';
    else if (noteType.includes('deprecation') || noteType.includes('deprecated')) categoryClass = 'deprecation';
    
    card.className = `note-card type-${categoryClass}`;
    
    // Card header
    const cardHeader = document.createElement('div');
    cardHeader.className = 'card-header';
    
    const typeBadge = document.createElement('span');
    typeBadge.className = 'note-type-badge';
    typeBadge.textContent = note.type;
    
    const dateContainer = document.createElement('h3');
    dateContainer.className = 'note-date';
    dateContainer.innerHTML = `<i class="fa-regular fa-calendar"></i> <span>${note.date}</span>`;
    
    cardHeader.appendChild(typeBadge);
    cardHeader.appendChild(dateContainer);
    
    // Card body
    const cardBody = document.createElement('div');
    cardBody.className = 'note-body';
    cardBody.innerHTML = note.description;
    
    // Card actions
    const cardActions = document.createElement('div');
    cardActions.className = 'card-actions';
    
    // Copy link action
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn-card-action';
    copyBtn.title = 'Copy Link';
    copyBtn.setAttribute('aria-label', 'Copy link to this release note');
    copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
    copyBtn.addEventListener('click', () => {
        // Copy the specific anchor link to clipboard
        navigator.clipboard.writeText(note.link || window.location.href);
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
        copyBtn.classList.add('copied');
        
        setTimeout(() => {
            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
            copyBtn.classList.remove('copied');
        }, 2000);
    });
    
    // Open official post action
    const linkBtn = document.createElement('a');
    linkBtn.className = 'btn-card-action';
    linkBtn.title = 'View Official Release Note';
    linkBtn.setAttribute('aria-label', 'Open official release note page in new tab');
    linkBtn.href = note.link || 'https://cloud.google.com/bigquery/docs/release-notes';
    linkBtn.target = '_blank';
    linkBtn.rel = 'noopener noreferrer';
    linkBtn.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i>';
    
    cardActions.appendChild(copyBtn);
    cardActions.appendChild(linkBtn);
    
    card.appendChild(cardHeader);
    card.appendChild(cardBody);
    card.appendChild(cardActions);
    
    return card;
}
