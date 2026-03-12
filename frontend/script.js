let riskChartInstance = null;

// -------------------------------
// LOAD DASHBOARD
// -------------------------------
// -------------------------------
// CSV UPLOAD FROM FRONTEND
// -------------------------------

async function uploadCSV() {

    let fileInput = document.getElementById("csvFile")

    if (fileInput.files.length === 0) {
        alert("Please select a CSV file first")
        return
    }

    let formData = new FormData()
    formData.append("file", fileInput.files[0])

    try {

        let response = await fetch("http://127.0.0.1:8000/upload_csv", {
            method: "POST",
            body: formData
        })

        let result = await response.json()

        alert(result.message)

        // reload dashboard after upload
        loadDashboard()

    } catch (error) {

        console.error("Upload failed:", error)
    }
}
async function loadDashboard() {

    try {

        let response = await fetch("http://127.0.0.1:8000/run")

        let data = await response.json()

        updateMetrics(data)
        updatePatientTable(data)
        updateActivity(data.events)
        updateDoctors(data.treatments)
        updateCapacity(data)
        drawChart(data)

    } catch (error) {

        console.error("Error loading dashboard:", error)

    }
}



// -------------------------------
// UPDATE METRICS
// -------------------------------

function updateMetrics(data) {

    document.getElementById("riskScore").innerText =
        data.risk || 0

    document.getElementById("forecastRisk").innerText =
        Math.round((data.risk || 0) * 1.2)

    let arrived =
        data.events?.filter(e => e.event === "PATIENT_ARRIVAL").length || 0

    let treated =
        data.treatments?.length || 0

    let waiting = Math.max(arrived - treated, 0)

    document.getElementById("waitingPatients").innerText = waiting



    // -------------------------------
    // EMERGENCY ALERTS
    // -------------------------------

    let alertBox = document.getElementById("alerts")

    if (data.risk > 70) {

        alertBox.innerHTML =
            `<div class="alert">🚨 CRITICAL: ER risk extremely high</div>`

    } else if (data.risk > 40) {

        alertBox.innerHTML =
            `<div class="alert">⚠️ Warning: ER risk increasing</div>`

    } else {

        alertBox.innerHTML =
            `<div class="text-gray-400">No alerts</div>`
    }
}



// -------------------------------
// PATIENT TABLE
// -------------------------------

function updatePatientTable(data) {

    let table = document.getElementById("patientTable")

    table.innerHTML = ""

    data.treatments.forEach(t => {

        let row = `
<tr class="border-b border-gray-700">

<td class="p-2">${t.patient}</td>
<td class="p-2">${t.severity ?? "-"}</td>
<td class="p-2">${t.start}</td>
<td class="p-2">${t.end}</td>

</tr>
`

        table.innerHTML += row

    })
}



// -------------------------------
// ACTIVITY FEED
// -------------------------------

function updateActivity(events) {

    let feed = document.getElementById("activityFeed")

    feed.innerHTML = ""

    events.slice(-8).reverse().forEach(e => {

        let message = ""

        if (e.event === "PATIENT_ARRIVAL") {
            message = `🧍 Patient ${e.patient} arrived`
        }

        if (e.event === "TREATMENT_START") {
            message = `👨‍⚕️ ${e.doctor} started treating ${e.patient}`
        }

        if (e.event === "TREATMENT_END") {
            message = `✅ ${e.doctor} finished treatment for ${e.patient}`
        }

        let item = `<div class="text-gray-300 text-sm">${message}</div>`

        feed.innerHTML += item

    })
}



// -------------------------------
// DOCTOR STATUS
// -------------------------------

function updateDoctors(treatments) {

    let docT = document.getElementById("docT")
    let docC = document.getElementById("docC")
    let docG = document.getElementById("docG")

    docT.innerText = "Idle"
    docT.className = "doctor-idle"

    docC.innerText = "Idle"
    docC.className = "doctor-idle"

    docG.innerText = "Idle"
    docG.className = "doctor-idle"

    treatments.forEach(t => {

        if (t.doctor === "Doctor_T") {

            docT.innerText = `Treating ${t.patient}`
            docT.className = "doctor-busy"

        }

        if (t.doctor === "Doctor_C") {

            docC.innerText = `Treating ${t.patient}`
            docC.className = "doctor-busy"

        }

        if (t.doctor === "Doctor_G") {

            docG.innerText = `Treating ${t.patient}`
            docG.className = "doctor-busy"

        }

    })

}



// -------------------------------
// ER CAPACITY BAR
// -------------------------------

function updateCapacity(data) {

    let capacity = Math.min(100, data.treatments.length * 15)

    document.getElementById("capacityBar").style.width =
        capacity + "%"

}



// -------------------------------
// CHART
// -------------------------------

function drawChart(data) {

    let ctx = document.getElementById("riskChart")

    let labels = data.treatments.map(t => t.patient)

    let values = data.treatments.map((t, i) => i + 1)

    if (riskChartInstance) {
        riskChartInstance.destroy()
    }

    riskChartInstance = new Chart(ctx, {

        type: "line",

        data: {

            labels: labels,

            datasets: [{
                label: "Treatment Timeline",
                data: values,
                tension: 0.3
            }]

        },

        options: {
            responsive: true
        }

    })

}



// -------------------------------
// START DASHBOARD
// -------------------------------

loadDashboard();
setInterval(loadDashboard, 5000);
// -------------------------------
// LOAD SUBMISSION.JSON
// -------------------------------
// -------------------------------
// LOAD SUBMISSION JSON
// -------------------------------
async function loadSubmissionJSON() {
    try {
        let response = await fetch("http://127.0.0.1:8000/submission");
        let data = await response.json();

        let container = document.getElementById("submissionContainer");
        container.innerHTML = ""; // clear old content

        // create table
        let table = document.createElement("table");
        table.className = "w-full text-left mt-2";

        // table header
        let thead = document.createElement("thead");
        thead.innerHTML = `
            <tr class="text-gray-400">
                <th>Patient</th>
                <th>Severity</th>
                <th>Start</th>
                <th>End</th>
            </tr>
        `;
        table.appendChild(thead);

        // table body
        let tbody = document.createElement("tbody");

        data.forEach(p => {
            let row = document.createElement("tr");
            row.className = "border-b border-gray-700";

            // highlight severity >= 5 in red
            let severityClass = (parseInt(p.severity) >= 5) ? "text-red-400 font-bold" : "text-white";

            row.innerHTML = `
                <td class="p-2">${p.patient}</td>
                <td class="p-2 ${severityClass}">${p.severity}</td>
                <td class="p-2">${p.start}</td>
                <td class="p-2">${p.end}</td>
            `;
            tbody.appendChild(row);
        });

        table.appendChild(tbody);
        container.appendChild(table);

    } catch (error) {
        console.error("Error loading submission JSON:", error);
    }
}
loadSubmissionJSON();
setInterval(loadSubmissionJSON, 5000);

