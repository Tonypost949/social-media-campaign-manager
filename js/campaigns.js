// Campaign Management and Messaging Simulator

const SEED_CAMPAIGNS = [
    {
        id: "camp-1",
        name: "Security Auditing Outreach",
        audience: ["Investigative Journalist", "Lawyer"],
        platforms: ["X", "Threads", "Reddit"],
        template: "Hello {name},\n\nWe are sharing a secure tool audited for communication security. As a {role}, your confidentiality is critical. Direct message us for details.",
        status: "Completed",
        created: new Date(Date.now() - 86400000 * 2).toLocaleDateString(),
        sentCount: 4,
        failCount: 1,
        totalCount: 5,
        logs: [
            "[System] Campaign initialized on May 20, 2026",
            "[System] Found 5 matching targets. Starting queue...",
            "[Marcus Vance @ Reddit] Connected. Authenticated. Route payload sent. SUCCESS.",
            "[Elena Rostova @ Threads] Connected. Authenticated. Route payload sent. SUCCESS.",
            "[Dr. Kenji Tanaka @ X] Connection timeout on port 443. Retrying... Failed. ERROR: Account rate-limited.",
            "[Tariq Mahmood @ X] Connected. Authenticated. Route payload sent. SUCCESS.",
            "[Amina Al-Mansoor @ TikTok] Skipped - platform not selected.",
            "[Defend Press Freedom @ X] Connected. Authenticated. Route payload sent. SUCCESS.",
            "[System] Campaign finished. 4 delivered, 1 failed."
        ]
    },
    {
        id: "camp-2",
        name: "Protest Legal Aid Notice",
        audience: ["Protester", "Activist"],
        platforms: ["Instagram", "Facebook", "TikTok"],
        template: "Emergency legal aid contact: If you need pro-bono representation or arrest support, please call our hotline. Keep safe on the streets, {name}.",
        status: "Draft",
        created: new Date(Date.now() - 3600000 * 3).toLocaleDateString(),
        sentCount: 0,
        failCount: 0,
        totalCount: 0,
        logs: []
    }
];

function initCampaignDB() {
    if (!localStorage.getItem("signalrise_campaigns")) {
        localStorage.setItem("signalrise_campaigns", JSON.stringify(SEED_CAMPAIGNS));
    }
}

function getCampaigns() {
    initCampaignDB();
    return JSON.parse(localStorage.getItem("signalrise_campaigns"));
}

function saveCampaigns(campaigns) {
    localStorage.setItem("signalrise_campaigns", JSON.stringify(campaigns));
}

function addCampaign(campaign) {
    const campaigns = getCampaigns();
    const newCamp = {
        id: "camp-" + Date.now(),
        name: campaign.name,
        audience: campaign.audience,
        platforms: campaign.platforms,
        template: campaign.template,
        status: "Draft",
        created: new Date().toLocaleDateString(),
        sentCount: 0,
        failCount: 0,
        totalCount: 0,
        logs: [`[System] Campaign created as Draft on ${new Date().toLocaleString()}`]
    };
    campaigns.unshift(newCamp);
    saveCampaigns(campaigns);
    return newCamp;
}

function updateCampaign(campaign) {
    const campaigns = getCampaigns();
    const idx = campaigns.findIndex(c => c.id === campaign.id);
    if (idx !== -1) {
        campaigns[idx] = campaign;
        saveCampaigns(campaigns);
        return true;
    }
    return false;
}

function deleteCampaign(id) {
    let campaigns = getCampaigns();
    campaigns = campaigns.filter(c => c.id !== id);
    saveCampaigns(campaigns);
}

// Simple template parser
function parseTemplate(template, target) {
    return template
        .replace(/{name}/g, target.name)
        .replace(/{username}/g, target.username)
        .replace(/{role}/g, target.role)
        .replace(/{platform}/g, target.platform);
}

// Sleep helper
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Simulator Engine
class CampaignSimulator {
    constructor(campaignId, options = {}) {
        this.campaignId = campaignId;
        this.onLog = options.onLog || (() => {});
        this.onProgress = options.onProgress || (() => {});
        this.onComplete = options.onComplete || (() => {});
        this.isCancelled = false;
        this.speedMultiplier = options.speedMultiplier || 1.0; // 1 = normal, 2 = fast, etc.
    }

    cancel() {
        this.isCancelled = true;
    }

    async run() {
        const campaigns = getCampaigns();
        const campaign = campaigns.find(c => c.id === this.campaignId);
        if (!campaign) {
            this.onLog("ERROR: Campaign not found.");
            return;
        }

        // Set status to Running
        campaign.status = "Running";
        campaign.logs = [`[System] Launching Campaign: "${campaign.name}" at ${new Date().toLocaleString()}`];
        campaign.sentCount = 0;
        campaign.failCount = 0;
        campaign.totalCount = 0;
        saveCampaigns(campaigns);

        const addLocalLog = (message) => {
            const currentCampaigns = getCampaigns();
            const curCamp = currentCampaigns.find(c => c.id === this.campaignId);
            if (curCamp) {
                curCamp.logs.push(message);
                saveCampaigns(currentCampaigns);
            }
            this.onLog(message);
        };

        const updateStats = (sent, failed, total) => {
            const currentCampaigns = getCampaigns();
            const curCamp = currentCampaigns.find(c => c.id === this.campaignId);
            if (curCamp) {
                curCamp.sentCount = sent;
                curCamp.failCount = failed;
                curCamp.totalCount = total;
                saveCampaigns(currentCampaigns);
            }
            this.onProgress(sent, failed, total);
        };

        // Find targets
        const allTargets = JSON.parse(localStorage.getItem("signalrise_targets") || "[]");
        const targetsToMessage = allTargets.filter(target => {
            const matchesAudience = campaign.audience.includes(target.role);
            const matchesPlatform = campaign.platforms.includes(target.platform);
            return matchesAudience && matchesPlatform;
        });

        addLocalLog(`[System] Scan complete. Found ${targetsToMessage.length} matching targets.`);

        if (targetsToMessage.length === 0) {
            campaign.status = "Completed";
            saveCampaigns(getCampaigns());
            addLocalLog(`[System] Campaign finished with zero matching targets.`);
            this.onComplete(campaign);
            return;
        }

        let sent = 0;
        let failed = 0;
        let total = targetsToMessage.length;
        updateStats(sent, failed, total);

        // Fetch settings for connection stubs
        const settings = JSON.parse(localStorage.getItem("signalrise_settings") || "{}");

        for (let i = 0; i < targetsToMessage.length; i++) {
            if (this.isCancelled) {
                addLocalLog(`[Warning] Campaign cancelled by operator.`);
                const finalCampaigns = getCampaigns();
                const curCamp = finalCampaigns.find(c => c.id === this.campaignId);
                if (curCamp) {
                    curCamp.status = "Cancelled";
                    saveCampaigns(finalCampaigns);
                }
                this.onComplete(curCamp);
                return;
            }

            const target = targetsToMessage[i];
            const platform = target.platform;

            // Check if target is DND
            if (target.status === "DND") {
                addLocalLog(`[Skip] [${target.name} @ ${target.platform}]: Marked Do Not Disturb (DND). Skipping.`);
                total--;
                updateStats(sent, failed, total);
                continue;
            }

            addLocalLog(`[Queue] Initializing contact stream with ${target.name} via ${target.platform}...`);
            await sleep(600 / this.speedMultiplier);

            // Step 1: Network Route / API Check
            const credentialConfigured = settings[platform.toLowerCase() + "_enabled"] !== false; 
            addLocalLog(`[Routing] Checking security tunnel to ${target.platform} servers...`);
            await sleep(500 / this.speedMultiplier);

            if (!credentialConfigured) {
                addLocalLog(`[Security Warning] Platform ${target.platform} connection is disabled or unconfigured in settings.`);
                // We'll still simulate, but with higher error probability
            }

            // Step 2: Auth handshake simulation
            addLocalLog(`[Auth] Resolving handle authorization for @${target.username}...`);
            await sleep(700 / this.speedMultiplier);

            // Dynamic message generation
            const finalMessage = parseTemplate(campaign.template, target);
            
            // Random Failure Logic
            // If settings credential not configured, 20% fail rate. If configured, 5% fail rate.
            const failChance = credentialConfigured ? 0.05 : 0.20;
            const isSuccess = Math.random() > failChance;

            if (isSuccess) {
                addLocalLog(`[Encrypted Handshake] Handshake verified. Handing off message segment: "${finalMessage.substring(0, 45)}..."`);
                await sleep(800 / this.speedMultiplier);

                addLocalLog(`[Deliver] [${target.name} @ ${target.platform}]: SUCCESS. Delivery confirmation hash: SR-${Math.floor(Math.random() * 899999 + 100000)}`);
                sent++;
                
                // Update target's status in DB to "Contacted"
                updateTargetStatus(target.id, "Contacted");
            } else {
                addLocalLog(`[Auth Error] [${target.name} @ ${target.platform}]: FAILED. Remote socket rejected transmission. Reason: Platform Rate Limiting or DMs restricted.`);
                failed++;
            }

            updateStats(sent, failed, total);
            await sleep(1000 / this.speedMultiplier); // Gap between user messages
        }

        // Finalize Campaign
        const finalCampaigns = getCampaigns();
        const curCamp = finalCampaigns.find(c => c.id === this.campaignId);
        if (curCamp) {
            curCamp.status = "Completed";
            curCamp.logs.push(`[System] Campaign completed successfully at ${new Date().toLocaleString()}. Total Sent: ${sent}, Failed: ${failed}.`);
            saveCampaigns(finalCampaigns);
            this.onComplete(curCamp);
        }
    }
}
