
let allLogs = [];

async function loadLogs() {
    try {
        const response = await fetch("/api/logs");

        if (!response.ok) {
            throw new Error("Server response error");
        }

        allLogs = await response.json();

        updateDashboard();
        renderLogs();
        renderAlerts();
        evaluateModel();

    } catch (error) {
        document.getElementById("logTable").innerHTML =
            '<tr><td colspan="8">Unable to load records. Check Python server.</td></tr>';

        console.error(error);
    }
}

// Dashboard statistics
function updateDashboard() {
    const total = allLogs.length;
    const success = allLogs.filter(log => log.status === "Success").length;
    const failed = allLogs.filter(log => log.status === "Failed").length;
    const alerts = allLogs.filter(log => log.detected).length;

    document.getElementById("total").textContent = total;
    document.getElementById("success").textContent = success;
    document.getElementById("failed").textContent = failed;
    document.getElementById("alerts").textContent = alerts;
}

// Login records table
function renderLogs() {
    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const filteredLogs = allLogs.filter(log =>
        log.user.toLowerCase().includes(search) ||
        log.location.toLowerCase().includes(search)
    );

    const table = document.getElementById("logTable");

    if (filteredLogs.length === 0) {
        table.innerHTML =
            '<tr><td colspan="8">No matching records found.</td></tr>';
        return;
    }

    table.innerHTML = filteredLogs.map(log => `
        <tr>
            <td>${escapeHTML(log.id)}</td>
            <td>${escapeHTML(log.user)}</td>
            <td>${escapeHTML(log.location)}</td>
            <td>${escapeHTML(log.hour)}:00</td>
            <td>${escapeHTML(log.status)}</td>
            <td>${escapeHTML(log.device)}</td>
            <td>${escapeHTML(log.risk_score)}</td>
            <td class="${escapeHTML(log.risk_level.toLowerCase())}">
                ${escapeHTML(log.risk_level)}
            </td>
        </tr>
    `).join("");
}

// Security alerts
function renderAlerts() {
    const alertList = document.getElementById("alertList");

    const suspiciousLogs = allLogs.filter(log => log.detected);

    if (suspiciousLogs.length === 0) {
        alertList.textContent = "No suspicious activities detected.";
        return;
    }

    alertList.innerHTML = suspiciousLogs.map(log => `
        <div class="alert-item">
            <strong>High Risk Alert - ${escapeHTML(log.user)}</strong>
            <p>Location: ${escapeHTML(log.location)}</p>
            <p>Time: ${escapeHTML(log.hour)}:00</p>
            <p>Risk Score: ${escapeHTML(log.risk_score)}/100</p>
            <p>Reason: ${escapeHTML((log.reasons || []).join(", "))}</p>
        </div>
    `).join("");
}

// Safe HTML text conversion
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Model evaluation
function evaluateModel() {
    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;

    allLogs.forEach(log => {
        const actualAnomaly = log.expected === "Anomaly";
        const predictedAnomaly = log.detected;

        if (actualAnomaly && predictedAnomaly) {
            tp++;
        } else if (!actualAnomaly && !predictedAnomaly) {
            tn++;
        } else if (!actualAnomaly && predictedAnomaly) {
            fp++;
        } else {
            fn++;
        }
    });

    const total = tp + tn + fp + fn;

    const accuracy = total > 0
        ? ((tp + tn) / total * 100).toFixed(1)
        : "0.0";

    document.getElementById("tp").textContent = tp;
    document.getElementById("tn").textContent = tn;
    document.getElementById("fp").textContent = fp;
    document.getElementById("fn").textContent = fn;
    document.getElementById("accuracy").textContent = accuracy + "%";
}

// Test login attempt
document.getElementById("testForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const hour = Number(document.getElementById("testHour").value);

    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
        alert("Please enter a valid hour between 0 and 23.");
        return;
    }

    const testLog = {
        id: 999,
        user: document.getElementById("testUser").value,
        location: document.getElementById("testLocation").value,
        hour: hour,
        status: document.getElementById("testStatus").value,
        device: document.getElementById("testDevice").value
    };

    const resultBox = document.getElementById("testResult");

    resultBox.textContent = "Analyzing login attempt...";

    try {
        const response = await fetch("/api/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify([testLog])
        });

        if (!response.ok) {
            throw new Error("Analysis failed");
        }

        const results = await response.json();
        const result = results[0];

        // Build result safely without inserting user input as HTML
        resultBox.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Analysis Result";

        const details = [
            ["User", result.user],
            ["Risk Score", result.risk_score + "/100"],
            ["Risk Level", result.risk_level],
            ["Suspicious Activity", result.detected ? "Yes" : "No"],
            ["Reasons", (result.reasons || []).join(", ") || "No unusual activity found"]
        ];

        resultBox.appendChild(heading);

        details.forEach(([label, value]) => {
            const paragraph = document.createElement("p");
            const strong = document.createElement("strong");

            strong.textContent = label + ": ";
            paragraph.appendChild(strong);
            paragraph.appendChild(document.createTextNode(String(value)));

            resultBox.appendChild(paragraph);
        });

    } catch (error) {
        resultBox.textContent =
            "Unable to analyze. Please check whether the Python server is running.";

        console.error(error);
    }
});

// Search event
document.getElementById("searchInput").addEventListener("input", renderLogs);

// Load application data
loadLogs();

