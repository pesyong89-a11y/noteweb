
const authForm = document.getElementById("authForm");
const switchAuth = document.getElementById("switchAuth");

let isRegister = false;

function getUsers() {
    return JSON.parse(localStorage.getItem("notespace_users") || "[]");
}

switchAuth.addEventListener("click", function (event) {
    event.preventDefault();

    isRegister = !isRegister;

    document.getElementById("authTitle").textContent =
        isRegister ? "Create account" : "Welcome back";

    document.getElementById("authSubtitle").textContent =
        isRegister
            ? "Create your personal workspace."
            : "Login to continue to your workspace.";

    document.getElementById("authButton").textContent =
        isRegister ? "Register" : "Login";

    document.getElementById("nameGroup").classList.toggle("hidden", !isRegister);

    document.getElementById("switchText").textContent =
        isRegister ? "Already have an account?" : "Don't have an account?";

    switchAuth.textContent = isRegister ? "Login" : "Register";

    document.getElementById("authError").textContent = "";
});

authForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const error = document.getElementById("authError");

    let users = getUsers();

    if (isRegister) {
        if (name.length < 2) {
            error.textContent = "Please enter your name.";
            return;
        }

        if (password.length < 8) {
            error.textContent = "Password must be at least 8 characters.";
            return;
        }

        if (users.some(user => user.email === email)) {
            error.textContent = "This email is already registered.";
            return;
        }

        const user = {
            id: crypto.randomUUID(),
            name,
            email,
            password
        };

        users.push(user);
        localStorage.setItem("notespace_users", JSON.stringify(users));

        localStorage.setItem("notespace_session", user.id);

        window.location.href = "dashboard.html";

    } else {
        const user = users.find(
            user => user.email === email && user.password === password
        );

        if (!user) {
            error.textContent = "Incorrect email or password.";
            return;
        }

        localStorage.setItem("notespace_session", user.id);

        window.location.href = "dashboard.html";
    }
});
