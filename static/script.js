let latestResults = [];
let users = JSON.parse(localStorage.getItem("users")) || [];

window.addEventListener("DOMContentLoaded", function () {
    document.getElementById("loginPage").style.display = "flex";
    document.getElementById("mainPage").style.display = "none";

    document.getElementById("loginBtn").onclick = login;
    document.getElementById("logoutBtn").onclick = logout;
    document.getElementById("registerBtn").onclick = registerUser;

    document.getElementById("showLoginBtn").onclick = showLoginForm;
    document.getElementById("showRegisterBtn").onclick = showRegisterForm;

    document.getElementById("threshold").addEventListener("input", function () {
        document.getElementById("thresholdValue").innerText = this.value + "%";
    });
});

function showLoginForm() {
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("registerForm").style.display = "none";
    document.getElementById("loginMsg").innerText = "";
}

function showRegisterForm() {
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("registerForm").style.display = "block";
    document.getElementById("loginMsg").innerText = "";
}

function registerUser() {
    let username = document.getElementById("registerUsername").value.trim();
    let password = document.getElementById("registerPassword").value.trim();

    if (username === "" || password === "") {
        document.getElementById("loginMsg").innerText =
            "Enter username and password to register";
        document.getElementById("loginMsg").style.color = "red";
        return;
    }

    let existingUser = users.find(user => user.username === username);

    if (existingUser) {
        document.getElementById("loginMsg").innerText =
            "User already exists";
        document.getElementById("loginMsg").style.color = "orange";
        return;
    }

    users.push({
        username: username,
        password: password
    });

    localStorage.setItem("users", JSON.stringify(users));

    document.getElementById("loginMsg").innerText =
        "Registration successful. Now login.";
    document.getElementById("loginMsg").style.color = "#4cff4c";

    document.getElementById("registerUsername").value = "";
    document.getElementById("registerPassword").value = "";

    showLoginForm();
}

function login() {
    let username = document.getElementById("username").value.trim();
    let password = document.getElementById("password").value.trim();

    let validUser = users.find(user =>
        user.username === username &&
        user.password === password
    );

    if (!validUser) {
        document.getElementById("loginMsg").innerText =
            "Invalid username or password. Please register first.";
        document.getElementById("loginMsg").style.color = "red";
        return;
    }

    document.getElementById("loginPage").style.display = "none";
    document.getElementById("mainPage").style.display = "block";
    document.getElementById("loggedUser").innerText = "Welcome, " + username;
}

function logout() {
    document.getElementById("mainPage").style.display = "none";
    document.getElementById("loginPage").style.display = "flex";

    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    document.getElementById("loginMsg").innerText = "";
    document.getElementById("loggedUser").innerText = "";
}

function uploadFile() {
    let fileInput = document.getElementById("excelFile");
    let file = fileInput.files[0];

    if (!file) {
        alert("Please select Excel file");
        return;
    }

    let formData = new FormData();
    formData.append("file", file);

    fetch("/upload", {
        method: "POST",
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        let message = document.getElementById("uploadMessage");

        if (data.status === "success") {
            message.innerHTML = "✅ Excel uploaded successfully";
            message.style.color = "#22c55e";

            document.getElementById("searchSection").style.display = "block";
            document.getElementById("excelPreview").style.display = "block";

            document.getElementById("totalRows").innerText = data.rows;
            document.getElementById("totalColumns").innerText = data.columns_count;

            let columnSelect = document.getElementById("columnSelect");
            columnSelect.innerHTML = "";

            data.columns.forEach(column => {
                let option = document.createElement("option");
                option.value = column;
                option.textContent = column;
                columnSelect.appendChild(option);
            });

            let table = document.getElementById("excelTable");
            table.innerHTML = "";

            let headerRow = "<tr>";
            data.columns.forEach(col => {
                headerRow += `<th>${col}</th>`;
            });
            headerRow += "</tr>";
            table.innerHTML += headerRow;

            data.table_data.forEach(row => {
                let rowHTML = "<tr>";
                data.columns.forEach(col => {
                    rowHTML += `<td>${row[col]}</td>`;
                });
                rowHTML += "</tr>";
                table.innerHTML += rowHTML;
            });
        } else {
            message.innerHTML = "❌ Upload failed";
            message.style.color = "red";
        }
    });
}

function searchMaterial() {
    let column = document.getElementById("columnSelect").value;
    let material = document.getElementById("materialInput").value;
    let threshold = document.getElementById("threshold").value;

    fetch("/search", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            column: column,
            material: material,
            threshold: threshold
        })
    })
    .then(response => response.json())
    .then(data => {
        let resultMessage = document.getElementById("resultMessage");
        let resultSection = document.getElementById("resultSection");
        let resultTable = document.getElementById("resultTable");

        resultTable.innerHTML = "";
        latestResults = [];

        if (data.status === "success") {
            latestResults = data.results;
            resultSection.style.display = "block";

            resultMessage.className = data.duplicate ? "success" : "warning";
            resultMessage.innerHTML = data.message;

            data.results.forEach(item => {
                let row = `
                    <tr>
                        <td>${item.row}</td>
                        <td>${item.material}</td>
                        <td>${item.score}%</td>
                        <td>${item.status}</td>
                    </tr>
                `;
                resultTable.innerHTML += row;
            });
        } else {
            resultMessage.className = "error";
            resultMessage.innerHTML = data.message;
            resultSection.style.display = "none";
        }
    });
}

function downloadCSV() {
    if (latestResults.length === 0) {
        alert("No results available");
        return;
    }

    let csv = "Excel Row,Material Name,Similarity %,Status\n";

    latestResults.forEach(item => {
        csv += `${item.row},"${item.material}",${item.score},${item.status}\n`;
    });

    let blob = new Blob([csv], {
        type: "text/csv"
    });

    let url = window.URL.createObjectURL(blob);
    let a = document.createElement("a");

    a.href = url;
    a.download = "material_duplicate_report.csv";
    a.click();
}