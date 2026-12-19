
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
            <td>${log.id}</td>
            <td>${log.user}</td>
            <td>${log.location}</td>
            <td>${log.hour}:00</td>
            <td>${log.status}</td>
            <td>${log.device}</td>
            <td>${log.risk_score}</td>
            <td class="${log.risk_level.toLowerCase()}">
                ${log.risk_level}
            </td>
        </tr>
    `).join("");
}

function renderAlerts() {
    const alertList = document.getElementById("alertList");

    const suspiciousLogs = allLogs.filter(log => log.detected);

    if (suspiciousLogs.length === 0) {
        alertList.innerHTML = "<p>No suspicious activities detected.</p>";
        return;
    }

    alertList.innerHTML = suspiciousLogs.map(log => `
        <div class="alert-item">
            <strong>High Risk Alert - ${log.user}</strong>
            <p>Location: ${log.location}</p>
            <p>Time: ${log.hour}:00</p>
            <p>Risk Score: ${log.risk_score}/100</p>
            <p>Reason: ${log.reasons.join(", ")}</p>
        </div>
    `).join("");
}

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

        resultBox.innerHTML = `
            <h3>Analysis Result</h3>
            <p><strong>User:</strong> ${result.user}</p>
            <p><strong>Risk Score:</strong> ${result.risk_score}/100</p>
            <p><strong>Risk Level:</strong>
                <span class="${result.risk_level.toLowerCase()}">
                    ${result.risk_level}
                </span>
            </p>
            <p><strong>Suspicious Activity:</strong>
                ${result.detected ? "Yes" : "No"}
            </p>
            <p><strong>Reasons:</strong>
                ${result.reasons.length > 0
                    ? result.reasons.join(", ")
                    : "No unusual activity found"}
            </p>
        `;

    } catch (error) {
        resultBox.textContent =
            "Unable to analyze. Please check whether the Python server is running.";
        console.error(error);
    }
});

loadLogs();
