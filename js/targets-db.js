// Target Database and Seed Data for SignalRise Campaign Manager

const SEED_TARGETS = [
    {
        id: "target-1",
        name: "Sarah Jenkins",
        username: "sarah_j_climate",
        role: "Activist",
        platform: "X",
        bio: "Climate justice advocate, organizer at YouthForEarth. Focusing on fossil fuel divestment.",
        reach: "12.4K",
        status: "Active",
        lastActive: "10 mins ago"
    },
    {
        id: "target-2",
        name: "Marcus Vance",
        username: "u/marcus_reports",
        role: "Investigative Journalist",
        platform: "Reddit",
        bio: "Independent investigative journalist covering corporate pollution and government accountability.",
        reach: "45.2K",
        status: "Active",
        lastActive: "1 hour ago"
    },
    {
        id: "target-3",
        name: "Human Rights Watchdog",
        username: "hrwatchdog_intl",
        role: "Non-profit",
        platform: "Facebook",
        bio: "Global non-profit monitoring civil liberty violations and supporting legal advocacy.",
        reach: "250K",
        status: "Active",
        lastActive: "3 mins ago"
    },
    {
        id: "target-4",
        name: "Elena Rostova",
        username: "elena.rostova.law",
        role: "Lawyer",
        platform: "Threads",
        bio: "Human rights defense attorney, representing activists and protesters pro-bono.",
        reach: "8.9K",
        status: "Active",
        lastActive: "5 hours ago"
    },
    {
        id: "target-5",
        name: "David Miller",
        username: "david_protests_nyc",
        role: "Protester",
        platform: "Instagram",
        bio: "Local community organizer, direct action participant, and police accountability observer.",
        reach: "5.6K",
        status: "Active",
        lastActive: "23 mins ago"
    },
    {
        id: "target-6",
        name: "Amina Al-Mansoor",
        username: "@amina.reports",
        role: "Investigative Journalist",
        platform: "TikTok",
        bio: "Video journalist documenting labor strikes and union organizing efforts in real-time.",
        reach: "115K",
        status: "Active",
        lastActive: "12 mins ago"
    },
    {
        id: "target-7",
        name: "Defend Press Freedom",
        username: "pressfreedom_foundation",
        role: "Non-profit",
        platform: "X",
        bio: "Supporting journalists worldwide with legal funds and secure communication training.",
        reach: "84K",
        status: "Active",
        lastActive: "35 mins ago"
    },
    {
        id: "target-8",
        name: "Carlos Mendez",
        username: "u/carlos_organizes",
        role: "Activist",
        platform: "Reddit",
        bio: "Moderator for mutual aid networks and tenants union representative.",
        reach: "3.1K",
        status: "Contacted",
        lastActive: "2 days ago"
    },
    {
        id: "target-9",
        name: "Sophia Zhang",
        username: "sophia_zhang_justice",
        role: "Lawyer",
        platform: "Instagram",
        bio: "Environmental lawyer litigating against chemical dumpers. Advocate for clean water acts.",
        reach: "15.3K",
        status: "Active",
        lastActive: "18 mins ago"
    },
    {
        id: "target-10",
        name: "London Solidarity Network",
        username: "london_solidarity",
        role: "Protester",
        platform: "Threads",
        bio: "Decentralized action alerts, legal support guidelines, and strike solidarity updates.",
        reach: "22K",
        status: "DND",
        lastActive: "1 day ago"
    },
    {
        id: "target-11",
        name: "Dr. Kenji Tanaka",
        username: "kenji_research_data",
        role: "Investigative Journalist",
        platform: "X",
        bio: "Data journalist analyzing resource conflicts, satellite imagery of deforestation, and supply chains.",
        reach: "38.7K",
        status: "Active",
        lastActive: "4 mins ago"
    },
    {
        id: "target-12",
        name: "Bail Fund Coalition",
        username: "bailfund_coalition",
        role: "Non-profit",
        platform: "Facebook",
        bio: "Emergency bail support for peaceful demonstrators and low-income arrestees.",
        reach: "142K",
        status: "Active",
        lastActive: "14 mins ago"
    },
    {
        id: "target-13",
        name: "Tariq Mahmood",
        username: "tariq_defense",
        role: "Lawyer",
        platform: "X",
        bio: "Constitutional attorney specializing in free speech and assembly rights litigation.",
        reach: "29.4K",
        status: "Contacted",
        lastActive: "3 hours ago"
    },
    {
        id: "target-14",
        name: "Maya Lin",
        username: "@maya_on_the_ground",
        role: "Protester",
        platform: "TikTok",
        bio: "Documenting protest dynamics and crowd safety tips. Visual storyteller.",
        reach: "53.2K",
        status: "Active",
        lastActive: "2 mins ago"
    },
    {
        id: "target-15",
        name: "Indigenous Lands Project",
        username: "indigenous_lands",
        role: "Non-profit",
        platform: "Instagram",
        bio: "Amplifying voices of land defenders and indigenous sovereignty struggles globally.",
        reach: "98.1K",
        status: "Active",
        lastActive: "45 mins ago"
    }
];

// Initialize database in localStorage
function initTargetDB() {
    if (!localStorage.getItem("signalrise_targets")) {
        localStorage.setItem("signalrise_targets", JSON.stringify(SEED_TARGETS));
    }
}

function getTargets() {
    initTargetDB();
    return JSON.parse(localStorage.getItem("signalrise_targets"));
}

function saveTargets(targets) {
    localStorage.setItem("signalrise_targets", JSON.stringify(targets));
}

function addTarget(target) {
    const targets = getTargets();
    const newTarget = {
        id: "target-" + Date.now(),
        name: target.name,
        username: target.username,
        role: target.role,
        platform: target.platform,
        bio: target.bio || "No bio provided.",
        reach: target.reach || "0",
        status: target.status || "Active",
        lastActive: "Just now"
    };
    targets.unshift(newTarget);
    saveTargets(targets);
    return newTarget;
}

function updateTargetStatus(id, newStatus) {
    const targets = getTargets();
    const index = targets.findIndex(t => t.id === id);
    if (index !== -1) {
        targets[index].status = newStatus;
        saveTargets(targets);
        return true;
    }
    return false;
}

function deleteTarget(id) {
    let targets = getTargets();
    targets = targets.filter(t => t.id !== id);
    saveTargets(targets);
}

// Export targets as CSV string
function exportTargetsToCSV() {
    const targets = getTargets();
    const headers = ["Name", "Username", "Role", "Platform", "Bio", "Reach", "Status"];
    const rows = targets.map(t => [
        `"${t.name.replace(/"/g, '""')}"`,
        `"${t.username.replace(/"/g, '""')}"`,
        `"${t.role}"`,
        `"${t.platform}"`,
        `"${t.bio.replace(/"/g, '""')}"`,
        `"${t.reach}"`,
        `"${t.status}"`
    ]);
    return [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
}

// Parse imported CSV text and add targets
function importTargetsFromCSV(csvText) {
    try {
        const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
        if (lines.length <= 1) return 0; // Only headers or empty

        const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
        const added = [];

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            
            // Regex to parse CSV line correctly handling quotes
            const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
            const row = matches.map(m => m.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
            
            if (row.length === 0) continue;

            const name = row[0] || "Unknown Name";
            const username = row[1] || "unknown_handle";
            const role = row[2] || "Activist";
            const platform = row[3] || "X";
            const bio = row[4] || "";
            const reach = row[5] || "1.0K";
            const status = row[6] || "Active";

            added.push({ name, username, role, platform, bio, reach, status });
        }

        const currentTargets = getTargets();
        added.forEach(item => {
            const newTarget = {
                id: "target-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
                name: item.name,
                username: item.username,
                role: item.role,
                platform: item.platform,
                bio: item.bio || "Imported via CSV.",
                reach: item.reach,
                status: item.status,
                lastActive: "Just imported"
            };
            currentTargets.unshift(newTarget);
        });

        saveTargets(currentTargets);
        return added.length;
    } catch (e) {
        console.error("Error parsing CSV:", e);
        return -1;
    }
}
