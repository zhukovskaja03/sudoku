// --- solver_app.js (Логика страницы решателя) ---
const grid = document.getElementById("solver-grid");

grid.classList.add("grid-9"); 

// 1. Создаем пустое поле
for (let box = 0; box < 9; box++) {
  const boxDiv = document.createElement("div");

  boxDiv.classList.add("box", "box-9");

  for (let cell = 0; cell < 9; cell++) {
    const input = document.createElement("input");

    input.classList.add("input-9"); 

    const r = Math.floor(box / 3) * 3 + Math.floor(cell / 3);
    const c = (box % 3) * 3 + (cell % 3);

    input.dataset.row = r;
    input.dataset.col = c;
    
    input.addEventListener("input", () => {
      if (!/^[1-9]$/.test(input.value)) { input.value = ""; }
      input.classList.remove("error", "user");
    });

    input.addEventListener("keydown", (e) => {
      const r = parseInt(input.dataset.row), c = parseInt(input.dataset.col);
      let nextR = r, nextC = c;
      switch (e.key) {
        case "ArrowUp": nextR = Math.max(0, r - 1); e.preventDefault(); break;
        case "ArrowDown": nextR = Math.min(8, r + 1); e.preventDefault(); break;
        case "ArrowLeft": nextC = Math.max(0, c - 1); e.preventDefault(); break;
        case "ArrowRight": nextC = Math.min(8, c + 1); e.preventDefault(); break;
      }
      if (nextR !== r || nextC !== c) {
        const nextInput = document.querySelector(`input[data-row="${nextR}"][data-col="${nextC}"]`);
        if (nextInput) nextInput.focus();
      }
    });

    boxDiv.appendChild(input);
  }
  grid.appendChild(boxDiv);
}

function solveCustomSudoku() {
  let board = Array.from({ length: 9 }, () => Array(9).fill(0));
  let inputs = document.querySelectorAll("input");
  let isValidInput = true;
  
  inputs.forEach(input => {
    input.classList.remove("error", "user");
    const r = parseInt(input.dataset.row);
    const c = parseInt(input.dataset.col);
    if (input.value !== "") {
      const val = parseInt(input.value);
      board[r][c] = val;
      input.classList.add("fixed"); 
    }
  });

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== 0) {
        let val = board[r][c];
        board[r][c] = 0; 
        if (!isValid(board, r, c, val, 9, 3, 3)) {
          isValidInput = false;
          let wrongInput = document.querySelector(`input[data-row="${r}"][data-col="${c}"]`);
          wrongInput.classList.add("error");
        }
        board[r][c] = val; 
      }
    }
  }

  if (!isValidInput) {
    document.getElementById("alert-title").innerText = "Ошибка ввода! ❌";
    document.getElementById("alert-text").innerText = "Красные клетки конфликтуют друг с другом. Проверьте правильность переписывания!";
    document.getElementById("alertModal").style.display = "flex";
    return;
  }

  if (solve(board, 9, 3, 3)) {
    inputs.forEach(input => {
      const r = parseInt(input.dataset.row);
      const c = parseInt(input.dataset.col);
      if (input.value === "") {
        input.value = board[r][c];
        input.classList.add("user"); 
      }
    });
  } else {
    document.getElementById("alert-title").innerText = "Нет решения! 🤷‍♂️";
    document.getElementById("alert-text").innerText = "У этого судоку нет правильного решения! Возможно, вы ошиблись при вводе.";
    document.getElementById("alertModal").style.display = "flex";
  }
}

// 3. Очистка поля
function clearSolver() {
  document.querySelectorAll("input").forEach(input => {
    input.value = "";
    input.classList.remove("error", "user", "fixed");
  });
}

// 4. Поддержка темной темы на новой странице
function toggleTheme() {
  document.body.classList.toggle("dark-theme");
  const btn = document.getElementById("theme-btn");
  if (document.body.classList.contains("dark-theme")) {
    btn.innerText = "☀️ Светлая тема";
    localStorage.setItem("sudokuTheme", "dark");
  } else {
    btn.innerText = "🌙 Темная тема";
    localStorage.setItem("sudokuTheme", "light");
  }
}

// Применяем тему при загрузке
if (localStorage.getItem("sudokuTheme") === "dark") {
  document.body.classList.add("dark-theme");
  document.getElementById("theme-btn").innerText = "☀️ Светлая тема";
}

function closeAlertModal() {
  document.getElementById("alertModal").style.display = "none";
}
