/**
 * Tavoitteet 2026 - Goals Tracking Application
 * A modern, feature-rich goal tracking app with local storage persistence
 */

// ===== State Management =====
let goals = [];
let activeFilter = 'all';

// ===== Category Configuration =====
const CATEGORIES = {
    terveys: { emoji: '🏃', name: 'Terveys' },
    työ: { emoji: '💼', name: 'Työ' },
    oppiminen: { emoji: '📚', name: 'Oppiminen' },
    talous: { emoji: '💰', name: 'Talous' },
    ihmissuhteet: { emoji: '❤️', name: 'Ihmissuhteet' },
    harrastukset: { emoji: '🎨', name: 'Harrastukset' },
    muu: { emoji: '✨', name: 'Muu' }
};

// ===== DOM Elements =====
const elements = {
    addGoalToggle: document.getElementById('addGoalToggle'),
    addGoalForm: document.getElementById('addGoalForm'),
    closeFormBtn: document.getElementById('closeFormBtn'),
    goalsGrid: document.getElementById('goalsGrid'),
    emptyState: document.getElementById('emptyState'),
    categoryFilters: document.getElementById('categoryFilters'),
    goalModal: document.getElementById('goalModal'),
    modalClose: document.getElementById('modalClose'),
    modalContent: document.getElementById('modalContent'),
    progressRing: document.getElementById('progressRing'),
    progressPercentage: document.getElementById('progressPercentage'),
    yearProgressFill: document.getElementById('yearProgressFill'),
    yearProgressLabel: document.getElementById('yearProgressLabel'),
    completedStat: document.getElementById('completedStat'),
    progressStat: document.getElementById('progressStat')
};

// ===== Initialization =====
function init() {
    loadGoals();
    setupEventListeners();
    addSvgGradient();
    updateUI();
    updateYearProgress();
}

function addSvgGradient() {
    // Add SVG gradient definition for the progress ring
    const svg = document.querySelector('.progress-ring');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
        <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#6366f1"/>
            <stop offset="50%" style="stop-color:#8b5cf6"/>
            <stop offset="100%" style="stop-color:#a855f7"/>
        </linearGradient>
    `;
    svg.insertBefore(defs, svg.firstChild);
    elements.progressRing.style.stroke = 'url(#progressGradient)';
}

// ===== Event Listeners =====
function setupEventListeners() {
    // Form toggle
    elements.addGoalToggle.addEventListener('click', () => toggleForm(true));
    elements.closeFormBtn.addEventListener('click', () => toggleForm(false));

    // Form submission
    elements.addGoalForm.addEventListener('submit', handleFormSubmit);

    // Category filters
    elements.categoryFilters.addEventListener('click', handleFilterClick);

    // Modal
    elements.modalClose.addEventListener('click', closeModal);
    elements.goalModal.addEventListener('click', (e) => {
        if (e.target === elements.goalModal) closeModal();
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
            toggleForm(false);
        }
    });
}

// ===== Form Handling =====
function toggleForm(show) {
    if (show) {
        elements.addGoalToggle.classList.add('hidden');
        elements.addGoalForm.classList.add('active');
        document.getElementById('goalTitle').focus();
    } else {
        elements.addGoalToggle.classList.remove('hidden');
        elements.addGoalForm.classList.remove('active');
        elements.addGoalForm.reset();
    }
}

function handleFormSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('goalTitle').value.trim();
    const description = document.getElementById('goalDescription').value.trim();
    const category = document.getElementById('goalCategory').value;
    const deadline = document.getElementById('goalDeadline').value;
    const milestonesInput = document.getElementById('goalMilestones').value.trim();

    // Parse milestones
    const milestones = milestonesInput
        ? milestonesInput.split(',').map((m, index) => ({
            id: Date.now() + index,
            text: m.trim(),
            completed: false
        }))
        : [];

    const newGoal = {
        id: Date.now(),
        title,
        description,
        category,
        deadline,
        milestones,
        completed: false,
        createdAt: new Date().toISOString()
    };

    goals.push(newGoal);
    saveGoals();
    updateUI();
    toggleForm(false);

    // Animate the new card
    setTimeout(() => {
        const newCard = document.querySelector(`[data-goal-id="${newGoal.id}"]`);
        if (newCard) {
            newCard.style.animation = 'slideUp 0.5s ease';
        }
    }, 50);
}

// ===== Filter Handling =====
function handleFilterClick(e) {
    const filterBtn = e.target.closest('.filter-btn');
    if (!filterBtn) return;

    // Update active state
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    filterBtn.classList.add('active');

    activeFilter = filterBtn.dataset.category;
    renderGoals();
}

// ===== Goal Rendering =====
function renderGoals() {
    const filteredGoals = activeFilter === 'all'
        ? goals
        : goals.filter(g => g.category === activeFilter);

    if (filteredGoals.length === 0) {
        elements.goalsGrid.innerHTML = '';
        elements.emptyState.classList.add('active');
        return;
    }

    elements.emptyState.classList.remove('active');
    
    elements.goalsGrid.innerHTML = filteredGoals.map(goal => {
        const progress = calculateGoalProgress(goal);
        const cat = CATEGORIES[goal.category];
        const deadlineDate = new Date(goal.deadline);
        const formattedDeadline = deadlineDate.toLocaleDateString('fi-FI', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });

        return `
            <article class="goal-card" data-category="${goal.category}" data-goal-id="${goal.id}">
                <div class="goal-card-header">
                    <span class="goal-category-badge">
                        <span>${cat.emoji}</span>
                        ${cat.name}
                    </span>
                    <button class="goal-status ${goal.completed ? 'completed' : ''}" 
                            onclick="event.stopPropagation(); toggleGoalComplete(${goal.id})"
                            aria-label="${goal.completed ? 'Merkitse kesken' : 'Merkitse valmiiksi'}">
                        ${goal.completed ? '✓' : ''}
                    </button>
                </div>
                <h3 class="goal-title">${escapeHtml(goal.title)}</h3>
                ${goal.description ? `<p class="goal-description">${escapeHtml(goal.description)}</p>` : ''}
                <div class="goal-progress">
                    <div class="goal-progress-header">
                        <span class="goal-progress-label">Edistyminen</span>
                        <span class="goal-progress-value">${progress}%</span>
                    </div>
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${progress}%"></div>
                    </div>
                </div>
                <div class="goal-footer">
                    <span class="goal-deadline">
                        📅 ${formattedDeadline}
                    </span>
                    ${goal.milestones.length > 0 
                        ? `<span class="goal-milestones-count">
                            ${goal.milestones.filter(m => m.completed).length}/${goal.milestones.length} välitavoitetta
                           </span>` 
                        : ''}
                </div>
            </article>
        `;
    }).join('');

    // Add click listeners to goal cards
    document.querySelectorAll('.goal-card').forEach(card => {
        card.addEventListener('click', () => {
            const goalId = parseInt(card.dataset.goalId);
            openGoalModal(goalId);
        });
    });
}

function calculateGoalProgress(goal) {
    if (goal.completed) return 100;
    if (goal.milestones.length === 0) return 0;
    
    const completedMilestones = goal.milestones.filter(m => m.completed).length;
    return Math.round((completedMilestones / goal.milestones.length) * 100);
}

// ===== Modal Handling =====
function openGoalModal(goalId) {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    const progress = calculateGoalProgress(goal);
    const cat = CATEGORIES[goal.category];
    const deadlineDate = new Date(goal.deadline);
    const formattedDeadline = deadlineDate.toLocaleDateString('fi-FI', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    elements.modalContent.innerHTML = `
        <div class="modal-header" data-category="${goal.category}">
            <span class="modal-category">
                ${cat.emoji} ${cat.name}
            </span>
            <h2 class="modal-title">${escapeHtml(goal.title)}</h2>
            ${goal.description ? `<p class="modal-description">${escapeHtml(goal.description)}</p>` : ''}
        </div>

        <div class="modal-section" data-category="${goal.category}">
            <h3 class="modal-section-title">📊 Edistyminen</h3>
            <div class="modal-progress-bar">
                <div class="modal-progress-fill" style="width: ${progress}%"></div>
            </div>
            <div class="modal-progress-stats">
                <span>${progress}% valmis</span>
                <span>Tavoite: ${formattedDeadline}</span>
            </div>
        </div>

        ${goal.milestones.length > 0 ? `
            <div class="modal-section" data-category="${goal.category}">
                <h3 class="modal-section-title">🎯 Välitavoitteet</h3>
                <ul class="milestones-list">
                    ${goal.milestones.map(m => `
                        <li class="milestone-item ${m.completed ? 'completed' : ''}" 
                            onclick="toggleMilestone(${goal.id}, ${m.id})">
                            <div class="milestone-checkbox">
                                ${m.completed ? '✓' : ''}
                            </div>
                            <span class="milestone-text">${escapeHtml(m.text)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        ` : ''}

        <div class="modal-actions">
            <button class="modal-btn modal-btn-primary" onclick="toggleGoalComplete(${goal.id}); closeModal();">
                ${goal.completed ? '🔄 Merkitse kesken' : '✅ Merkitse valmiiksi'}
            </button>
            <button class="modal-btn modal-btn-danger" onclick="deleteGoal(${goal.id})">
                🗑️ Poista tavoite
            </button>
        </div>
    `;

    elements.goalModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    elements.goalModal.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== Goal Actions =====
function toggleGoalComplete(goalId) {
    const goal = goals.find(g => g.id === goalId);
    if (goal) {
        goal.completed = !goal.completed;
        if (goal.completed) {
            // Mark all milestones as completed
            goal.milestones.forEach(m => m.completed = true);
        }
        saveGoals();
        updateUI();
    }
}

function toggleMilestone(goalId, milestoneId) {
    const goal = goals.find(g => g.id === goalId);
    if (goal) {
        const milestone = goal.milestones.find(m => m.id === milestoneId);
        if (milestone) {
            milestone.completed = !milestone.completed;
            
            // Check if all milestones are completed
            if (goal.milestones.every(m => m.completed)) {
                goal.completed = true;
            } else {
                goal.completed = false;
            }
            
            saveGoals();
            updateUI();
            openGoalModal(goalId); // Refresh modal
        }
    }
}

function deleteGoal(goalId) {
    if (confirm('Haluatko varmasti poistaa tämän tavoitteen?')) {
        goals = goals.filter(g => g.id !== goalId);
        saveGoals();
        updateUI();
        closeModal();
    }
}

// ===== Progress Updates =====
function updateProgressRing() {
    if (goals.length === 0) {
        elements.progressRing.style.strokeDashoffset = 534;
        elements.progressPercentage.textContent = '0%';
        return;
    }

    const totalProgress = goals.reduce((sum, goal) => sum + calculateGoalProgress(goal), 0);
    const averageProgress = Math.round(totalProgress / goals.length);
    
    // Calculate stroke dash offset (534 is the circumference)
    const offset = 534 - (534 * averageProgress / 100);
    elements.progressRing.style.strokeDashoffset = offset;
    elements.progressPercentage.textContent = `${averageProgress}%`;
}

function updateYearProgress() {
    const now = new Date();
    const startOfYear = new Date(2026, 0, 1);
    const endOfYear = new Date(2026, 11, 31, 23, 59, 59);
    
    // Calculate year progress
    const totalDays = (endOfYear - startOfYear) / (1000 * 60 * 60 * 24);
    const daysPassed = Math.max(0, (now - startOfYear) / (1000 * 60 * 60 * 24));
    const yearProgress = Math.min(100, Math.round((daysPassed / totalDays) * 100));
    
    elements.yearProgressFill.style.width = `${yearProgress}%`;
    elements.yearProgressLabel.textContent = `Vuodesta kulunut: ${yearProgress}%`;
}

function updateStats() {
    const completedGoals = goals.filter(g => g.completed).length;
    const totalProgress = goals.length > 0
        ? Math.round(goals.reduce((sum, goal) => sum + calculateGoalProgress(goal), 0) / goals.length)
        : 0;

    elements.completedStat.querySelector('.stat-value').textContent = completedGoals;
    elements.progressStat.querySelector('.stat-value').textContent = `${totalProgress}%`;
}

// ===== UI Updates =====
function updateUI() {
    renderGoals();
    updateProgressRing();
    updateStats();
}

// ===== Local Storage =====
function saveGoals() {
    localStorage.setItem('tavoitteet2026', JSON.stringify(goals));
}

function loadGoals() {
    const saved = localStorage.getItem('tavoitteet2026');
    if (saved) {
        try {
            goals = JSON.parse(saved);
        } catch (e) {
            console.error('Failed to load goals:', e);
            goals = [];
        }
    }
}

// ===== Utility Functions =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', init);

// ===== Make functions globally accessible =====
window.toggleGoalComplete = toggleGoalComplete;
window.toggleMilestone = toggleMilestone;
window.deleteGoal = deleteGoal;
window.closeModal = closeModal;
</CodeContent>
<parameter name="EmptyFile">false
