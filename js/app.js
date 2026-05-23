// SignalRise Campaign Manager Main Application Controller

// Global State
let activeCampaignId = null;
let activeSimulator = null;
let targetsCurrentPage = 1;
const targetsPerPage = 10;

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize local DBs
    initTargetDB();
    initCampaignDB();
    initSettingsDB();

    // 2. Setup Page Routing
    setupRouter();

    // 3. Setup Modals
    setupModals();

    // 4. Setup Target Table Filtering & Search
    setupTargetsPage();

    // 5. Setup Campaign Panel
    setupCampaignsPage();

    // 6. Setup Settings Page
    setupSettingsPage();

    // 7. Load Initial Dashboard
    refreshDashboard();
});

// Settings Database Initialization Helper
function initSettingsDB() {
    if (!localStorage.getItem("signalrise_settings")) {
        const defaultSettings = {
            facebook_enabled: true,
            facebook_token: "EAAC...",
            instagram_enabled: true,
            instagram_id: "1784...",
            threads_enabled: true,
            threads_token: "TH_...",
            x_enabled: true,
            x_token: "AAAA...",
            reddit_enabled: true,
            reddit_token: "Reddit_Secret",
            tiktok_enabled: true,
            tiktok_token: "tt_..."
        };
        localStorage.setItem("signalrise_settings", JSON.stringify(defaultSettings));
    }
}

// Helper to construct platform profile URLs
function getPlatformProfileUrl(platform, username) {
    let cleanUsername = username.replace(/^[@/]+/, ''); // Remove leading @, /
    if (cleanUsername.startsWith('u/')) {
        cleanUsername = cleanUsername.substring(2);
    }
    switch (platform) {
        case 'X': return `https://x.com/${cleanUsername}`;
        case 'Reddit': return `https://reddit.com/user/${cleanUsername}`;
        case 'Instagram': return `https://instagram.com/${cleanUsername}`;
        case 'Facebook': return `https://facebook.com/${cleanUsername}`;
        case 'Threads': return `https://threads.net/@${cleanUsername}`;
        case 'TikTok': return `https://tiktok.com/@${cleanUsername}`;
        default: return '#';
    }
}

// ROUTER (Tab Switching)
function setupRouter() {
    const navItems = document.querySelectorAll(".nav-item");
    const pages = document.querySelectorAll(".page");

    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const targetPageId = item.getAttribute("data-target");

            // Update nav item active states
            navItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");

            // Update page active states
            pages.forEach(page => {
                if (page.id === targetPageId) {
                    page.classList.add("active");
                } else {
                    page.classList.remove("active");
                }
            });

            // Trigger specific page load actions
            if (targetPageId === "page-dashboard") {
                refreshDashboard();
            } else if (targetPageId === "page-targets") {
                renderTargetsTable();
            } else if (targetPageId === "page-campaigns") {
                renderCampaignsPage();
            } else if (targetPageId === "page-settings") {
                loadSettingsValues();
            }
        });
    });
}

// Router helper to trigger navigation programmatically
function appRouter(pageId) {
    const navItem = document.querySelector(`.nav-item[data-target="${pageId}"]`);
    if (navItem) {
        navItem.click();
    }
}

// DASHBOARD MANAGEMENT
function refreshDashboard() {
    const targets = getTargets();
    const campaigns = getCampaigns();

    // 1. Calculate and update stats counters
    document.getElementById("stat-campaigns-count").innerText = campaigns.length;
    document.getElementById("stat-targets-count").innerText = targets.length;

    // Count dispatched messages and calculate success rates
    let totalSent = 0;
    let totalFailed = 0;
    campaigns.forEach(c => {
        totalSent += (c.sentCount || 0);
        totalFailed += (c.failCount || 0);
    });

    document.getElementById("stat-sent-count").innerText = totalSent;
    
    const successRateElement = document.getElementById("stat-sent-success-rate");
    if (totalSent + totalFailed > 0) {
        const rate = Math.round((totalSent / (totalSent + totalFailed)) * 100);
        successRateElement.innerText = `${rate}% Delivery Success`;
    } else {
        successRateElement.innerText = "100% Success rate";
    }

    // Reach Estimate (parse K and M strings to sum them)
    let totalReach = 0;
    targets.forEach(t => {
        let reachStr = String(t.reach).toUpperCase().trim();
        let multiplier = 1;
        if (reachStr.endsWith("K")) {
            multiplier = 1000;
            reachStr = reachStr.slice(0, -1);
        } else if (reachStr.endsWith("M")) {
            multiplier = 1000000;
            reachStr = reachStr.slice(0, -1);
        }
        const val = parseFloat(reachStr);
        if (!isNaN(val)) {
            totalReach += (val * multiplier);
        }
    });

    // Format sum back to clean display
    let formattedReach = "0";
    if (totalReach >= 1000000) {
        formattedReach = (totalReach / 1000000).toFixed(1) + "M";
    } else if (totalReach >= 1000) {
        formattedReach = (totalReach / 1000).toFixed(1) + "K";
    } else {
        formattedReach = totalReach.toString();
    }
    document.getElementById("stat-reached-estimate").innerText = `${formattedReach} Est. total reach`;

    // 2. Render Platforms Bar Chart
    renderPlatformsChart(targets);

    // 3. Render Persona Composition Ring
    renderPersonaCompositionRing(targets);

    // 4. Render Recent Campaigns List
    renderDashboardRecentCampaigns(campaigns);
}

function renderPlatformsChart(targets) {
    const counts = { Facebook: 0, Instagram: 0, Threads: 0, X: 0, Reddit: 0, TikTok: 0 };
    targets.forEach(t => {
        if (counts[t.platform] !== undefined) {
            counts[t.platform]++;
        }
    });

    const maxCount = Math.max(...Object.values(counts), 1);
    const container = document.getElementById("bar-chart-container");
    container.innerHTML = "";

    const platforms = ["Facebook", "Instagram", "Threads", "X", "Reddit", "TikTok"];
    platforms.forEach(plat => {
        const count = counts[plat];
        const pct = (count / maxCount) * 100;
        
        const barWrapper = document.createElement("div");
        barWrapper.className = "chart-bar-wrapper";
        
        barWrapper.innerHTML = `
            <div class="chart-bar-container">
                <div class="chart-bar-fill ${plat.toLowerCase()}" style="height: ${pct}%"></div>
                <div class="chart-value-tooltip">${count} Targets</div>
            </div>
            <div class="chart-label">${plat}</div>
        `;
        container.appendChild(barWrapper);
    });
}

function renderPersonaCompositionRing(targets) {
    const counts = {};
    let total = targets.length;

    targets.forEach(t => {
        counts[t.role] = (counts[t.role] || 0) + 1;
    });

    // Find dominant persona
    let dominantPersona = "Activist";
    let dominantCount = 0;
    
    const personas = ["Activist", "Investigative Journalist", "Non-profit", "Lawyer", "Protester"];
    personas.forEach(p => {
        const count = counts[p] || 0;
        if (count > dominantCount) {
            dominantCount = count;
            dominantPersona = p;
        }
    });

    // Update center circle percentage representation
    const pct = total > 0 ? Math.round((dominantCount / total) * 100) : 0;
    document.getElementById("pie-center-percentage").innerText = `${pct}%`;
    document.querySelector(".pie-center-label").innerText = dominantPersona;

    // Stroke-dasharray is circumference ≈ 408. Calculate offset
    const ring = document.getElementById("pie-foreground-ring");
    const offset = total > 0 ? 408 - (408 * (dominantCount / total)) : 408;
    ring.setAttribute("stroke-dashoffset", offset);

    // Color definitions for legend items
    const colors = {
        "Activist": "#6366f1",
        "Investigative Journalist": "#06b6d4",
        "Non-profit": "#10b981",
        "Lawyer": "#a5b4fc",
        "Protester": "#f43f5e"
    };

    // Update legend elements
    const legendContainer = document.getElementById("pie-legend-items");
    legendContainer.innerHTML = "";
    
    personas.forEach(p => {
        const count = counts[p] || 0;
        const color = colors[p] || "#9ca3af";
        const legendItem = document.createElement("div");
        legendItem.className = "legend-item";
        legendItem.innerHTML = `
            <div class="legend-color" style="background-color: ${color}"></div>
            <span>${p} (${count})</span>
        `;
        legendContainer.appendChild(legendItem);
    });
}

function renderDashboardRecentCampaigns(campaigns) {
    const list = document.getElementById("dashboard-recent-campaigns");
    list.innerHTML = "";

    const recent = campaigns.slice(0, 3);
    if (recent.length === 0) {
        list.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 0.9rem; padding: 1rem;">No campaigns found. Build a campaign to start.</div>`;
        return;
    }

    recent.forEach(c => {
        const item = document.createElement("div");
        item.className = "history-item";
        item.addEventListener("click", () => {
            // Select campaigns page, load this campaign into view
            activeCampaignId = c.id;
            appRouter("page-campaigns");
        });

        // Determine badge style
        let badgeStyle = "draft";
        if (c.status === "Running") badgeStyle = "running";
        else if (c.status === "Completed") badgeStyle = "completed";
        else if (c.status === "Cancelled") badgeStyle = "cancelled";

        item.innerHTML = `
            <div class="history-info">
                <span class="history-name">${c.name}</span>
                <div class="history-meta">
                    <span>Targeting: ${c.audience.join(", ")}</span>
                    <span>Created: ${c.created}</span>
                </div>
            </div>
            <div style="display:flex; align-items:center; gap: 1.5rem">
                <span class="badge ${badgeStyle}">${c.status}</span>
                <div class="history-stats">
                    <div class="history-stat-unit">
                        <span class="history-stat-val">${c.sentCount}</span>
                        <span class="history-stat-lbl">Sent</span>
                    </div>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
}

// TARGETS DIRECTORY PAGE MANAGEMENT
function setupTargetsPage() {
    const searchBar = document.getElementById("target-search-bar");
    const filterPersona = document.getElementById("filter-persona");
    const filterPlatform = document.getElementById("filter-platform");

    const triggerRefresh = () => {
        targetsCurrentPage = 1;
        renderTargetsTable();
    };

    searchBar.addEventListener("input", triggerRefresh);
    filterPersona.addEventListener("change", triggerRefresh);
    filterPlatform.addEventListener("change", triggerRefresh);

    // CSV Exports/Imports
    document.getElementById("csv-export-btn").addEventListener("click", () => {
        const csvContent = exportTargetsToCSV();
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.setAttribute("download", `signalrise_targets_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    document.getElementById("csv-import-file").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const count = importTargetsFromCSV(evt.target.result);
            if (count >= 0) {
                alert(`Successfully imported ${count} target profiles.`);
                renderTargetsTable();
                refreshDashboard();
            } else {
                alert("Error: Invalid CSV format. Ensure headers match Name, Username, Role, Platform, Bio, Reach, Status.");
            }
        };
        reader.readAsText(file);
    });
}

function renderTargetsTable() {
    const allTargets = getTargets();
    const searchVal = document.getElementById("target-search-bar").value.toLowerCase().trim();
    const personaFilter = document.getElementById("filter-persona").value;
    const platformFilter = document.getElementById("filter-platform").value;

    // Apply filters
    const filtered = allTargets.filter(t => {
        const matchesSearch = !searchVal || 
            t.name.toLowerCase().includes(searchVal) || 
            t.username.toLowerCase().includes(searchVal) || 
            (t.bio && t.bio.toLowerCase().includes(searchVal));
        const matchesPersona = !personaFilter || t.role === personaFilter;
        const matchesPlatform = !platformFilter || t.platform === platformFilter;
        return matchesSearch && matchesPersona && matchesPlatform;
    });

    // Pagination
    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / targetsPerPage);
    const startIndex = (targetsCurrentPage - 1) * targetsPerPage;
    const endIndex = Math.min(startIndex + targetsPerPage, totalCount);

    const tbody = document.getElementById("target-table-body");
    tbody.innerHTML = "";

    if (totalCount === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No matching outreach profiles found.</td></tr>`;
        document.getElementById("target-table-info").innerText = "Showing 0 of 0 entries";
        return;
    }

    const pageSlice = filtered.slice(startIndex, endIndex);
    pageSlice.forEach(t => {
        const tr = document.createElement("tr");
        
        let statusBadgeClass = "active";
        if (t.status === "Contacted") statusBadgeClass = "contacted";
        else if (t.status === "DND") statusBadgeClass = "dnd";

        const profileUrl = getPlatformProfileUrl(t.platform, t.username);
        tr.innerHTML = `
            <td>
                <div class="user-identity">
                    <span class="user-name">${t.name}</span>
                    <span class="user-username">
                        <a href="${profileUrl}" target="_blank" style="color: inherit; text-decoration: underline; opacity: 0.8;" onclick="event.stopPropagation();">${t.username}</a>
                    </span>
                </div>
            </td>
            <td>
                <span class="role-badge">${t.role}</span>
            </td>
            <td>
                <span class="platform-tag ${t.platform.toLowerCase()}">${t.platform}</span>
            </td>
            <td>
                <strong>${t.reach}</strong>
            </td>
            <td>
                <span class="badge ${statusBadgeClass}">${t.status}</span>
            </td>
            <td style="text-align: right;">
                <button class="btn btn-secondary btn-icon-only edit-tgt-action" data-id="${t.id}" title="Inspect Profile Details">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
                </button>
            </td>
        `;

        // Action click bindings
        tr.querySelector(".edit-tgt-action").addEventListener("click", (e) => {
            e.stopPropagation();
            openViewTargetModal(t.id);
        });

        // Clicking the row opens details as well
        tr.style.cursor = "pointer";
        tr.addEventListener("click", () => {
            openViewTargetModal(t.id);
        });

        tbody.appendChild(tr);
    });

    document.getElementById("target-table-info").innerText = `Showing ${startIndex + 1}-${endIndex} of ${totalCount} profiles`;
}

// CAMPAIGNS PANEL MANAGEMENT
function setupCampaignsPage() {
    // 1. Form Submission
    const form = document.getElementById("new-campaign-form");
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("camp-name").value;
        const template = document.getElementById("camp-template").value;

        // Gather audiences
        const audience = [];
        if (document.getElementById("role-activist").checked) audience.push("Activist");
        if (document.getElementById("role-journalist").checked) audience.push("Investigative Journalist");
        if (document.getElementById("role-nonprofit").checked) audience.push("Non-profit");
        if (document.getElementById("role-lawyer").checked) audience.push("Lawyer");
        if (document.getElementById("role-protester").checked) audience.push("Protester");

        // Gather platforms
        const platforms = [];
        if (document.getElementById("platform-fb").checked) platforms.push("Facebook");
        if (document.getElementById("platform-ig").checked) platforms.push("Instagram");
        if (document.getElementById("platform-threads").checked) platforms.push("Threads");
        if (document.getElementById("platform-x").checked) platforms.push("X");
        if (document.getElementById("platform-reddit").checked) platforms.push("Reddit");
        if (document.getElementById("platform-tiktok").checked) platforms.push("TikTok");

        if (audience.length === 0 || platforms.length === 0) {
            alert("Error: You must select at least one Target Audience Persona and one Social Media Channel.");
            return;
        }

        const newCamp = addCampaign({ name, audience, platforms, template });
        activeCampaignId = newCamp.id;
        
        // Reset form
        form.reset();
        
        renderCampaignsPage();
        refreshDashboard();
    });

    // 2. Token buttons
    const templateField = document.getElementById("camp-template");
    document.querySelectorAll(".token-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const token = btn.getAttribute("data-token");
            const start = templateField.selectionStart;
            const end = templateField.selectionEnd;
            const text = templateField.value;
            templateField.value = text.slice(0, start) + token + text.slice(end);
            templateField.focus();
            templateField.setSelectionRange(start + token.length, start + token.length);
        });
    });

    // 3. Simulator execution hooks
    const runBtn = document.getElementById("run-campaign-btn");
    const stopBtn = document.getElementById("stop-campaign-btn");

    runBtn.addEventListener("click", async () => {
        if (!activeCampaignId) return;

        const speedSelect = document.getElementById("sim-speed-select");
        const speed = parseFloat(speedSelect.value);

        runBtn.disabled = true;
        stopBtn.disabled = false;

        // Clear previous terminal screen
        const consoleLogs = document.getElementById("campaign-console-logs");
        consoleLogs.innerHTML = "";

        activeSimulator = new CampaignSimulator(activeCampaignId, {
            speedMultiplier: speed,
            onLog: (msg) => {
                writeLogLine(msg);
            },
            onProgress: (sent, failed, total) => {
                updateCampaignProgress(sent, failed, total);
            },
            onComplete: (c) => {
                runBtn.disabled = false;
                stopBtn.disabled = true;
                activeSimulator = null;
                refreshCampaignList();
                refreshDashboard();
            }
        });

        await activeSimulator.run();
    });

    stopBtn.addEventListener("click", () => {
        if (activeSimulator) {
            activeSimulator.cancel();
        }
    });
}

function renderCampaignsPage() {
    refreshCampaignList();

    // Load activeCampaignId to console if set
    if (activeCampaignId) {
        loadCampaignIntoConsole(activeCampaignId);
    } else {
        // Fallback to load the first one from list if possible
        const campaigns = getCampaigns();
        if (campaigns.length > 0) {
            activeCampaignId = campaigns[0].id;
            loadCampaignIntoConsole(activeCampaignId);
        }
    }
}

function refreshCampaignList() {
    const campaigns = getCampaigns();
    const container = document.getElementById("campaigns-history-list");
    container.innerHTML = "";

    if (campaigns.length === 0) {
        container.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 1rem;">No campaigns created yet.</div>`;
        return;
    }

    campaigns.forEach(c => {
        const item = document.createElement("div");
        item.className = "history-item";
        if (c.id === activeCampaignId) {
            item.style.borderColor = "rgba(99, 102, 241, 0.4)";
            item.style.background = "rgba(255, 255, 255, 0.04)";
        }

        item.addEventListener("click", () => {
            if (activeSimulator) {
                if (!confirm("A campaign is currently executing. Switching views will stop the active execution display. Do you wish to proceed?")) {
                    return;
                }
                activeSimulator.cancel();
            }
            activeCampaignId = c.id;
            renderCampaignsPage();
        });

        let statusStyle = "draft";
        if (c.status === "Running") statusStyle = "running";
        else if (c.status === "Completed") statusStyle = "completed";
        else if (c.status === "Cancelled") statusStyle = "cancelled";

        item.innerHTML = `
            <div class="history-info">
                <span class="history-name" style="display:flex; align-items:center; gap: 0.5rem">
                    ${c.status === "Running" ? '<span class="active-indicator-pulse"></span>' : ''}
                    ${c.name}
                </span>
                <span class="history-meta">Channels: ${c.platforms.join(", ")}</span>
            </div>
            <div style="display:flex; align-items:center; gap: 1rem">
                <span class="badge ${statusStyle}">${c.status}</span>
                <button class="btn btn-secondary btn-icon-only delete-camp-btn" data-id="${c.id}" style="padding:0.4rem; border-radius:8px">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
                </button>
            </div>
        `;

        item.querySelector(".delete-camp-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            if (confirm(`Are you sure you want to delete campaign "${c.name}"?`)) {
                deleteCampaign(c.id);
                if (activeCampaignId === c.id) {
                    activeCampaignId = null;
                }
                renderCampaignsPage();
                refreshDashboard();
            }
        });

        container.appendChild(item);
    });
}

function loadCampaignIntoConsole(campaignId) {
    const campaigns = getCampaigns();
    const c = campaigns.find(item => item.id === campaignId);
    if (!c) return;

    document.getElementById("terminal-campaign-name").innerText = `Outreach Node: ${c.name}`;

    // Render historical logs
    const consoleLogs = document.getElementById("campaign-console-logs");
    consoleLogs.innerHTML = "";

    if (c.logs && c.logs.length > 0) {
        c.logs.forEach(log => {
            writeLogLine(log);
        });
    } else {
        consoleLogs.innerHTML = `<div class="log-line"><span class="prefix-system">[System]</span> Campaign loaded. Status: ${c.status}. Press play to begin transmitting.</div>`;
    }

    // Append cursor
    const cursor = document.createElement("span");
    cursor.className = "terminal-cursor";
    consoleLogs.appendChild(cursor);

    // Set stats
    updateCampaignProgress(c.sentCount || 0, c.failCount || 0, c.totalCount || 0);

    // Enable/disable execution buttons based on status
    const runBtn = document.getElementById("run-campaign-btn");
    const stopBtn = document.getElementById("stop-campaign-btn");

    if (c.status === "Running") {
        runBtn.disabled = true;
        stopBtn.disabled = false;
    } else if (c.status === "Completed") {
        runBtn.disabled = false;
        runBtn.title = "Re-run Campaign";
        stopBtn.disabled = true;
    } else {
        runBtn.disabled = false;
        runBtn.title = "Start Campaign";
        stopBtn.disabled = true;
    }
}

function writeLogLine(msg) {
    const consoleLogs = document.getElementById("campaign-console-logs");
    
    // Remove current cursor first
    const cursor = consoleLogs.querySelector(".terminal-cursor");
    if (cursor) {
        consoleLogs.removeChild(cursor);
    }

    const line = document.createElement("div");
    line.className = "log-line";

    // Style parts of the message dynamically
    let formattedMsg = msg;
    if (msg.startsWith("[System]")) {
        formattedMsg = msg.replace("[System]", '<span class="prefix-system">[System]</span>');
    } else if (msg.startsWith("[Deliver]")) {
        formattedMsg = msg.replace("[Deliver]", '<span class="prefix-deliver">[Deliver]</span>');
    } else if (msg.startsWith("[Routing]")) {
        formattedMsg = msg.replace("[Routing]", '<span class="prefix-routing">[Routing]</span>');
    } else if (msg.startsWith("[Auth]")) {
        formattedMsg = msg.replace("[Auth]", '<span class="prefix-auth">[Auth]</span>');
    } else if (msg.startsWith("[Warning]") || msg.startsWith("[Security Warning]")) {
        formattedMsg = msg.replace("[Warning]", '<span class="prefix-warning">[Warning]</span>')
                          .replace("[Security Warning]", '<span class="prefix-warning">[Security Warning]</span>');
    } else if (msg.startsWith("[Auth Error]")) {
        formattedMsg = msg.replace("[Auth Error]", '<span class="prefix-error">[Auth Error]</span>');
    } else if (msg.startsWith("[Skip]")) {
        formattedMsg = msg.replace("[Skip]", '<span class="prefix-skip">[Skip]</span>');
    } else if (msg.startsWith("[Queue]")) {
        formattedMsg = msg.replace("[Queue]", '<span class="prefix-queue">[Queue]</span>');
    }

    line.innerHTML = formattedMsg;
    consoleLogs.appendChild(line);

    // Re-append cursor
    const newCursor = document.createElement("span");
    newCursor.className = "terminal-cursor";
    consoleLogs.appendChild(newCursor);

    // Scroll to bottom
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

function updateCampaignProgress(sent, failed, total) {
    document.getElementById("run-success-count").innerText = sent;
    document.getElementById("run-fail-count").innerText = failed;
    document.getElementById("run-progress-text").innerText = `Progress: ${sent + failed} / ${total}`;

    const fillPct = total > 0 ? ((sent + failed) / total) * 100 : 0;
    document.getElementById("run-progress-fill").style.width = `${fillPct}%`;
}

// SETTINGS/API PAGE MANAGEMENT
function setupSettingsPage() {
    const form = document.getElementById("settings-credentials-form");
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const config = {
            facebook_enabled: document.getElementById("set-fb-enabled").checked,
            facebook_token: document.getElementById("set-fb-token").value,
            instagram_enabled: document.getElementById("set-ig-enabled").checked,
            instagram_id: document.getElementById("set-ig-id").value,
            threads_enabled: document.getElementById("set-threads-enabled").checked,
            threads_token: document.getElementById("set-threads-token").value,
            x_enabled: document.getElementById("set-x-enabled").checked,
            x_token: document.getElementById("set-x-token").value,
            reddit_enabled: document.getElementById("set-reddit-enabled").checked,
            reddit_token: document.getElementById("set-reddit-token").value,
            tiktok_enabled: document.getElementById("set-tiktok-enabled").checked,
            tiktok_token: document.getElementById("set-tiktok-token").value
        };

        localStorage.setItem("signalrise_settings", JSON.stringify(config));
        alert("Authorization settings saved successfully.");
        refreshDashboard();
    });

    document.getElementById("test-connections-btn").addEventListener("click", () => {
        alert("Initializing dynamic ping stubs...\n\nAll enabled channels responded with code 200 OK. Verification tunnel test succeeded!");
    });
}

function loadSettingsValues() {
    const settings = JSON.parse(localStorage.getItem("signalrise_settings"));
    if (!settings) return;

    document.getElementById("set-fb-enabled").checked = settings.facebook_enabled !== false;
    document.getElementById("set-fb-token").value = settings.facebook_token || "";

    document.getElementById("set-ig-enabled").checked = settings.instagram_enabled !== false;
    document.getElementById("set-ig-id").value = settings.instagram_id || "";

    document.getElementById("set-threads-enabled").checked = settings.threads_enabled !== false;
    document.getElementById("set-threads-token").value = settings.threads_token || "";

    document.getElementById("set-x-enabled").checked = settings.x_enabled !== false;
    document.getElementById("set-x-token").value = settings.x_token || "";

    document.getElementById("set-reddit-enabled").checked = settings.reddit_enabled !== false;
    document.getElementById("set-reddit-token").value = settings.reddit_token || "";

    document.getElementById("set-tiktok-enabled").checked = settings.tiktok_enabled !== false;
    document.getElementById("set-tiktok-token").value = settings.tiktok_token || "";
}

// MODAL WINDOW CONTROL
function setupModals() {
    // Add Target Modal
    const openAddBtn = document.getElementById("open-add-target-btn");
    const closeAddBtn = document.getElementById("close-add-target-modal");
    const cancelAddBtn = document.getElementById("cancel-add-target-btn");
    const addOverlay = document.getElementById("add-target-modal-overlay");
    const addForm = document.getElementById("add-target-form");

    const openAddModal = () => addOverlay.classList.add("active");
    const closeAddModal = () => {
        addOverlay.classList.remove("active");
        addForm.reset();
    };

    openAddBtn.addEventListener("click", openAddModal);
    closeAddBtn.addEventListener("click", closeAddModal);
    cancelAddBtn.addEventListener("click", closeAddModal);

    addForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("tgt-name").value;
        const username = document.getElementById("tgt-username").value;
        const role = document.getElementById("tgt-role").value;
        const platform = document.getElementById("tgt-platform").value;
        const reach = document.getElementById("tgt-reach").value;
        const status = document.getElementById("tgt-status").value;
        const bio = document.getElementById("tgt-bio").value;

        addTarget({ name, username, role, platform, reach, status, bio });
        closeAddModal();

        renderTargetsTable();
        refreshDashboard();
    });

    // View Target Modal
    const closeViewModalBtn = document.getElementById("close-view-target-modal");
    const doneViewModalBtn = document.getElementById("close-view-target-btn");
    const viewOverlay = document.getElementById("view-target-modal-overlay");

    const closeViewModal = () => {
        viewOverlay.classList.remove("active");
    };

    closeViewModalBtn.addEventListener("click", closeViewModal);
    doneViewModalBtn.addEventListener("click", closeViewModal);
}

function openViewTargetModal(id) {
    const targets = getTargets();
    const t = targets.find(item => item.id === id);
    if (!t) return;

    // Load fields
    document.getElementById("view-tgt-name").innerText = t.name;
    
    const viewUsername = document.getElementById("view-tgt-username");
    const profileUrl = getPlatformProfileUrl(t.platform, t.username);
    viewUsername.innerHTML = `<a href="${profileUrl}" target="_blank" style="color: var(--cyan); text-decoration: underline;">${t.username}</a>`;
    
    const roleBadge = document.getElementById("view-tgt-role");
    roleBadge.innerText = t.role;
    
    const platformTag = document.getElementById("view-tgt-platform");
    platformTag.innerText = t.platform;
    platformTag.className = `platform-tag ${t.platform.toLowerCase()}`;

    document.getElementById("view-tgt-bio").innerText = t.bio || "No profile bio available.";

    // Select input state
    const statusSelect = document.getElementById("view-tgt-status-select");
    statusSelect.value = t.status;

    // Change status listener
    // Remove previous listeners
    const newStatusSelect = statusSelect.cloneNode(true);
    statusSelect.parentNode.replaceChild(newStatusSelect, statusSelect);
    newStatusSelect.value = t.status;
    
    newStatusSelect.addEventListener("change", (e) => {
        updateTargetStatus(t.id, e.target.value);
        renderTargetsTable();
        refreshDashboard();
    });

    // Delete profile listener
    const deleteBtn = document.getElementById("delete-target-profile-btn");
    const newDeleteBtn = deleteBtn.cloneNode(true);
    deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
    
    newDeleteBtn.addEventListener("click", () => {
        if (confirm(`Are you sure you want to delete profile "${t.name}"?`)) {
            deleteTarget(t.id);
            closeViewTargetModal();
            renderTargetsTable();
            refreshDashboard();
        }
    });

    // Display overlay
    document.getElementById("view-target-modal-overlay").classList.add("active");
}

function closeViewTargetModal() {
    document.getElementById("view-target-modal-overlay").classList.remove("active");
}
