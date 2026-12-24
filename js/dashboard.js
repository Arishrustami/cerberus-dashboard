"use strict";

const modules = {
    xdr: ["XDR / Wazuh",
        "Agent monitoring, security alerts and endpoint detection."],
    network: ["Network Intelligence",
        "Device inventory, IP addresses, connections and network visibility."],
    packets: ["Wireshark / Packet Analysis",
        "Authorized packet captures, protocols and traffic statistics."],
    topology: ["Network Connectivity",
        "Cisco infrastructure, network segments and device connectivity."],
    hunting: ["Threat Hunting",
        "Indicators of compromise and security investigations."],
    detection: ["Detection",
        "Security detection rules and correlated events."],
    hardening: ["Hardening",
        "Configuration assessments and vulnerability management."],
    response: ["Active Response",
        "Review security response events. Administrative actions require authorization."],
    protection: ["Active Protections",
        "Monitoring coverage and security control status."]
};

function updateClock() {
    document.getElementById("clock").textContent =
        new Date().toLocaleTimeString("en-US", {
            hour12: false
        });
}

updateClock();
setInterval(updateClock, 1000);

const fullscreen = document.getElementById("fullscreen");

fullscreen.addEventListener("click", async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch {
        fullscreen.textContent = "USE F11";
    }
});

document.addEventListener("fullscreenchange", () => {
    fullscreen.textContent = document.fullscreenElement
        ? "EXIT FULL SCREEN"
        : "FULL SCREEN";
});

const dialog = document.getElementById("module-dialog");

document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => {
        const selected = button.dataset.module;

        if (selected === "overview") return;

        const module = modules[selected];
        if (!module) return;

        document.getElementById("module-title").textContent =
            module[0];

        document.getElementById("module-description").textContent =
            module[1] + " This public preview has no live connection.";

        dialog.showModal();
    });
});

document.getElementById("close-module")
    .addEventListener("click", () => dialog.close());

const statusItems = [
    "XDR Platform",
    "Network Monitoring",
    "Threat Hunting",
    "Packet Analysis",
    "Detection Engine",
    "Hardening Policies",
    "Active Response",
    "Active Protections"
];

const statusContainer =
    document.getElementById("security-status");

statusItems.forEach(name => {
    const row = document.createElement("div");
    row.className = "status-row";

    const label = document.createElement("span");
    label.textContent = name;

    const status = document.createElement("span");
    status.textContent = "PENDING";

    row.append(label, status);
    statusContainer.appendChild(row);
});
