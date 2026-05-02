const MODES = {
  fast: { size: 6, boxW: 3, boxH: 2, filled: 18, mistakes: 3, hints: 2 },
  easy: { size: 9, boxW: 3, boxH: 3, filled: 40, mistakes: 5, hints: 3 },
  medium: { size: 9, boxW: 3, boxH: 3, filled: 32, mistakes: 4, hints: 4 },
  hard: { size: 9, boxW: 3, boxH: 3, filled: 24, mistakes: 3, hints: 5 },
  extreme: { size: 16, boxW: 4, boxH: 4, filled: 110, mistakes: 5, hints: 10 },
  ultra: { size: 16, boxW: 4, boxH: 4, filled: 80, mistakes: 3, hints: 5 }
};

window.gameConfig = MODES["medium"];
let solutionBoard =[]; 
let mistakes = 0, maxMistakes = 3, hintsLeft = 0;
let isPencilMode = false, activeCell = null; 
let timerInterval = null, secondsElapsed = 0, isPaused = false, isGameOver = false;

// Динамическое создание сетки
function buildGrid() {
  const grid = document.getElementById("grid");
  grid.innerHTML = "";
  const { size, boxW, boxH } = window.gameConfig;
  grid.className = `grid grid-${size}`;

  const boxesAcross = size / boxW; 
  const regex = size === 16 ? /^[1-9A-Ga-g]$/ : (size === 6 ? /^[1-6]$/ : /^[1-9]$/);

  for (let box = 0; box < size; box++) {
    const boxDiv = document.createElement("div");
    boxDiv.className = `box box-${size}`;
    for (let cell = 0; cell < size; cell++) {
      const input = document.createElement("input");
      input.className = `input-${size}`;
      
      const boxRow = Math.floor(box / boxesAcross), boxCol = box % boxesAcross;
      const cellRow = Math.floor(cell / boxW), cellCol = cell % boxW;
      const r = boxRow * boxH + cellRow;
      const c = boxCol * boxW + cellCol;
      
      input.dataset.row = r; input.dataset.col = c;

      // Обработка ввода
      input.addEventListener("input", () => {
        if (solutionBoard.length === 0 || isPaused || isGameOver) { input.value = ""; return; }
        input.classList.remove("notes"); 
        
        if (input.value === "") {
          input.classList.remove("error");
          if (document.getElementById("error-mode").value === "paper") refreshPaperErrors();
          updateHighlights(input); updateNumberCounter(); return;
        }

        if (!regex.test(input.value)) { input.value = ""; return; }
        input.value = input.value.toUpperCase(); // Принудительно заглавные
        
        if (input.dataset.fixed !== "true") input.classList.add("user");

        const val = charToVal(input.value);
        const mode = document.getElementById("error-mode").value;
        let isError = false;

        if (mode === "strict") {
          if (val !== solutionBoard[r][c]) isError = true;
        } else {
          const br = Math.floor(r / boxH) * boxH, bc = Math.floor(c / boxW) * boxW;
          document.querySelectorAll("#grid input").forEach(other => {
            if (!other.value || other.classList.contains("notes") || other === input) return;
            const ir = parseInt(other.dataset.row), ic = parseInt(other.dataset.col);
            if (charToVal(other.value) === val) {
              if (ir === r || ic === c || (ir >= br && ir < br + boxH && ic >= bc && ic < bc + boxW)) isError = true;
            }
          });
        }

        if (isError) {
          input.classList.add("error"); mistakes++;
          document.getElementById("mistakes-count").innerText = mistakes;
          if (mistakes >= maxMistakes) { isGameOver = true; stopTimer(); document.getElementById("gameOverModal").style.display = "flex"; }
        } else { input.classList.remove("error"); }

        if (mode === "paper") refreshPaperErrors();
        updateHighlights(input); updateNumberCounter(); checkWin();
      });

      input.addEventListener("focus", () => {
        if (isPaused || isGameOver) { input.blur(); return; }
        activeCell = input; updateHighlights(input);
      });

      input.addEventListener("keydown", (e) => {
        if (isPaused || isGameOver) { e.preventDefault(); return; }

        if (regex.test(e.key) && input.dataset.fixed !== "true" && isPencilMode) {
          e.preventDefault(); 
          input.classList.add("notes"); input.classList.remove("user", "error");
          let char = e.key.toUpperCase();
          let current = input.value;
          if (current.includes(char)) input.value = current.replace(char, "");
          else input.value = (current + char).split('').sort().join('');
          updateHighlights(input); return; 
        }

        if (e.key === "Backspace" || e.key === "Delete") {
          if (input.dataset.fixed !== "true") {
            e.preventDefault(); input.value = ""; input.classList.remove("error", "user", "notes");
            if (document.getElementById("error-mode").value === "paper") refreshPaperErrors();
            updateHighlights(input); updateNumberCounter();
          } return;
        }

        let nextR = r, nextC = c;
        switch (e.key) {
          case "ArrowUp": nextR = Math.max(0, r - 1); e.preventDefault(); break;
          case "ArrowDown": nextR = Math.min(size - 1, r + 1); e.preventDefault(); break;
          case "ArrowLeft": nextC = Math.max(0, c - 1); e.preventDefault(); break;
          case "ArrowRight": nextC = Math.min(size - 1, c + 1); e.preventDefault(); break;
        }
        if (nextR !== r || nextC !== c) {
          const nextInp = document.querySelector(`input[data-row="${nextR}"][data-col="${nextC}"]`);
          if (nextInp) nextInp.focus();
        }
      });
      boxDiv.appendChild(input);
    }
    grid.appendChild(boxDiv);
  }
}

document.addEventListener("click", (e) => {
  if (e.target.tagName !== "INPUT" && !e.target.classList.contains("tool-btn")) { clearHighlights(); activeCell = null; }
});

// Инструменты
function clearUserInput() {
  if (isPaused || isGameOver) return;
  document.querySelectorAll("#grid input").forEach(inp => {
    if (inp.dataset.fixed !== "true") { inp.value = ""; inp.classList.remove("error", "user", "notes"); }
  });
  if (document.getElementById("error-mode").value === "paper") refreshPaperErrors();
  updateHighlights(activeCell); updateNumberCounter();
}

function eraseCell() {
  if (isPaused || isGameOver || !activeCell || activeCell.dataset.fixed === "true") return;
  activeCell.value = ""; activeCell.classList.remove("error", "user", "notes");
  if (document.getElementById("error-mode").value === "paper") refreshPaperErrors();
  updateHighlights(activeCell); updateNumberCounter(); activeCell.focus(); 
}

function useHint() {
  if (isPaused || isGameOver || !activeCell || activeCell.dataset.fixed === "true" || hintsLeft <= 0) return;
  const r = parseInt(activeCell.dataset.row), c = parseInt(activeCell.dataset.col);
  if (charToVal(activeCell.value) === solutionBoard[r][c]) return;

  activeCell.value = valToChar(solutionBoard[r][c]);
  activeCell.classList.remove("user", "error", "notes");
  activeCell.dataset.fixed = "true"; activeCell.classList.add("fixed"); activeCell.readOnly = true;

  hintsLeft--; document.getElementById("hints-count").innerText = hintsLeft;
  if (document.getElementById("error-mode").value === "paper") refreshPaperErrors();
  updateHighlights(activeCell); updateNumberCounter(); checkWin();
}

function togglePencil() {
  if (isPaused || isGameOver) return;
  isPencilMode = !isPencilMode;
  const btn = document.getElementById("pencil-btn");
  if (isPencilMode) btn.classList.add("active-tool"); else btn.classList.remove("active-tool");
  if (activeCell) activeCell.focus();
}

// Таймер и Действия
function startTimer(reset = true) {
  clearInterval(timerInterval); if (reset) secondsElapsed = 0; updateTimerDisplay();
  timerInterval = setInterval(() => { secondsElapsed++; updateTimerDisplay(); }, 1000);
}
function stopTimer() { clearInterval(timerInterval); }
function updateTimerDisplay() {
  const m = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
  const s = (secondsElapsed % 60).toString().padStart(2, '0');
  document.getElementById("timer").innerText = `${m}:${s}`;
}

function togglePause() {
  if (solutionBoard.length === 0 || isGameOver) return;
  isPaused = !isPaused;
  const overlay = document.getElementById("pauseOverlay"), pauseBtn = document.getElementById("pause-btn");
  if (isPaused) {
    stopTimer(); overlay.style.display = "flex"; pauseBtn.innerText = "▶️ Играть"; clearHighlights(); activeCell = null;
  } else {
    startTimer(false); overlay.style.display = "none"; pauseBtn.innerText = "⏸ Пауза";
  }
}

function checkWin() {
  let isWin = true;
  document.querySelectorAll("#grid input").forEach(input => {
    const r = parseInt(input.dataset.row), c = parseInt(input.dataset.col);
    if (!input.value || charToVal(input.value) !== solutionBoard[r][c]) isWin = false;
  });
  if (isWin) {
    isGameOver = true; stopTimer(); 
    document.getElementById("victory-time").innerText = document.getElementById("timer").innerText;
    document.getElementById("victoryModal").style.display = "flex"; 
  }
}

function giveUp() {
  if (solutionBoard.length === 0 || isGameOver) return;
  isGameOver = true; stopTimer(); clearHighlights(); activeCell = null;

  let emptyOrWrong =[];
  document.querySelectorAll("#grid input").forEach(input => {
    const r = parseInt(input.dataset.row), c = parseInt(input.dataset.col);
    input.classList.remove("error", "highlight-area", "highlight-same", "notes");
    if (input.dataset.fixed !== "true" && (input.value === "" || charToVal(input.value) !== solutionBoard[r][c])) {
      emptyOrWrong.push({ input, r, c }); input.value = ""; 
    }
  });

  emptyOrWrong.sort(() => Math.random() - 0.5);
  let index = 0;
  function fillNext() {
    if (index < emptyOrWrong.length) {
      const item = emptyOrWrong[index];
      item.input.value = valToChar(solutionBoard[item.r][item.c]);
      item.input.classList.add("user"); updateNumberCounter();
      index++; setTimeout(fillNext, 20); // Ускорили анимацию для 16х16
    } else { setTimeout(() => document.getElementById("giveUpModal").style.display = "flex", 300); }
  }
  fillNext();
}

function setBoard(board, isInitial = false) {
  document.querySelectorAll("#grid input").forEach(input => {
    const r = input.dataset.row, c = input.dataset.col, value = board[r][c];
    input.value = value ? valToChar(value) : "";
    input.classList.remove("fixed", "user", "notes"); input.readOnly = false;
    if (isInitial && value !== 0) {
      input.dataset.fixed = "true"; input.classList.add("fixed"); input.readOnly = true; 
    }
  });
}

function restartGame() { document.getElementById("gameOverModal").style.display = "none"; generateSudoku(); }

function generateSudoku() {
  const diffStr = document.getElementById("difficulty").value;
  window.gameConfig = MODES[diffStr];
  const { size, boxW, boxH, filled: targetFilled, mistakes: limitM, hints } = window.gameConfig;

  buildGrid(); // Строим HTML сетку нужного размера!

  const newGameBtn = document.getElementById("new-game-btn");
  if (newGameBtn) { newGameBtn.innerText = "🔄 Новая игра"; newGameBtn.classList.remove("btn-start"); }

  clearUI(); isGameOver = false; isPaused = false;
  document.getElementById("pauseOverlay").style.display = "none";
  document.getElementById("pause-btn").innerText = "⏸ Пауза";

  let board = Array.from({ length: size }, () => Array(size).fill(0));
  solve(board, size, boxW, boxH); 
  solutionBoard = board.map(row => [...row]); 

  maxMistakes = limitM; hintsLeft = hints; mistakes = 0; 
  document.getElementById("mistakes-count").innerText = mistakes;
  document.getElementById("max-mistakes").innerText = maxMistakes;
  document.getElementById("hints-count").innerText = hintsLeft;
  isPencilMode = false; document.getElementById("pencil-btn").classList.remove("active-tool"); activeCell = null;

  let cells =[];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells.push([r, c]);
  cells.sort(() => Math.random() - 0.5);
  let filled = size * size;

  for (let[r, c] of cells) {
    if (filled <= targetFilled) break;
    let backup = board[r][c]; board[r][c] = 0;
    
    // Для 16х16 пропускаем проверку уникальности (иначе браузер повиснет намертво)
    if (size <= 9) {
      let copy = board.map(row => row.slice());
      if (countSolutions(copy, size, boxW, boxH) !== 1) board[r][c] = backup; 
      else filled--; 
    } else {
      filled--;
    }
  }

  setBoard(board, true); updateNumberCounter(); startTimer(true); 
}

window.onload = () => {
  const isFirstVisit = !localStorage.getItem("sudokuVisited");
  const newGameBtn = document.getElementById("new-game-btn");

  if (isFirstVisit) {
    showRules();
    newGameBtn.innerText = "▶️ Играть";
    newGameBtn.classList.add("btn-start");
    localStorage.setItem("sudokuVisited", "true");
  }
};

function startGame() {
  generateSudoku();
}

buildGrid();