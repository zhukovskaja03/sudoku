function clearUI() {
  document.querySelectorAll("#grid input").forEach(input => {
    input.value = ""; input.dataset.fixed = "false"; input.readOnly = false;
    input.classList.remove("fixed", "user", "error", "highlight-area", "highlight-same", "notes");
  });
}

function clearHighlights() {
  document.querySelectorAll("#grid input").forEach(input => {
    input.classList.remove("highlight-area", "highlight-same");
  });
}

function updateHighlights(activeInput) {
  clearHighlights();
  if (!activeInput) return;

  const { boxW, boxH } = window.gameConfig;
  const r = parseInt(activeInput.dataset.row);
  const c = parseInt(activeInput.dataset.col);
  const val = activeInput.value.toUpperCase();
  const isNotes = activeInput.classList.contains("notes");

  const br = Math.floor(r / boxH) * boxH;
  const bc = Math.floor(c / boxW) * boxW;

  document.querySelectorAll("#grid input").forEach(input => {
    const ir = parseInt(input.dataset.row);
    const ic = parseInt(input.dataset.col);
    if (ir === r || ic === c || (ir >= br && ir < br + boxH && ic >= bc && ic < bc + boxW)) {
      input.classList.add("highlight-area");
    }
    if (val && !isNotes && input.value.toUpperCase() === val && !input.classList.contains("notes")) {
      input.classList.add("highlight-same");
    }
  });
}

function updateNumberCounter() {
  const counterPanel = document.getElementById("number-counter");
  if (!counterPanel) return;
  counterPanel.innerHTML = ""; 

  const { size } = window.gameConfig;
  let counts = {};
  for (let i = 1; i <= size; i++) counts[i] = 0;
  
  document.querySelectorAll("#grid input").forEach(input => {
    const val = charToVal(input.value);
    if (val >= 1 && val <= size && !input.classList.contains("notes") && !input.classList.contains("error")) {
      counts[val]++;
    }
  });

  for (let i = 1; i <= size; i++) {
    const left = size - counts[i];
    const item = document.createElement("div");
    item.className = "counter-item";
    if (left <= 0) item.classList.add("counter-done");

    const numSpan = document.createElement("span");
    numSpan.className = "counter-number";
    numSpan.innerText = valToChar(i);

    const countSpan = document.createElement("span");
    countSpan.className = "counter-count";
    countSpan.innerText = left > 0 ? left : 0;

    item.appendChild(numSpan);
    item.appendChild(countSpan);
    counterPanel.appendChild(item);
  }
}

function refreshPaperErrors() {
  const { boxW, boxH } = window.gameConfig;
  const inputs = document.querySelectorAll("#grid input");
  inputs.forEach(inp => { if (inp.dataset.fixed !== "true") inp.classList.remove("error"); });
  
  for (let i = 0; i < inputs.length; i++) {
    const inp1 = inputs[i];
    if (!inp1.value || inp1.classList.contains("notes")) continue;
    const r1 = parseInt(inp1.dataset.row), c1 = parseInt(inp1.dataset.col), v1 = charToVal(inp1.value);
    const b1R = Math.floor(r1 / boxH), b1C = Math.floor(c1 / boxW);

    for (let j = i + 1; j < inputs.length; j++) {
      const inp2 = inputs[j];
      if (!inp2.value || inp2.classList.contains("notes")) continue;
      const r2 = parseInt(inp2.dataset.row), c2 = parseInt(inp2.dataset.col), v2 = charToVal(inp2.value);
      const b2R = Math.floor(r2 / boxH), b2C = Math.floor(c2 / boxW);
      
      if (v1 === v2 && (r1 === r2 || c1 === c2 || (b1R === b2R && b1C === b2C))) {
        if (inp1.dataset.fixed !== "true") inp1.classList.add("error");
        if (inp2.dataset.fixed !== "true") inp2.classList.add("error");
      }
    }
  }
}

function showRules() { document.getElementById("rulesModal").style.display = "flex"; }
function closeRules() { document.getElementById("rulesModal").style.display = "none"; }
function closeGiveUpModal() { document.getElementById("giveUpModal").style.display = "none"; }
function closeVictoryModal() { document.getElementById("victoryModal").style.display = "none"; }

function toggleTheme() {
  document.body.classList.toggle("dark-theme");
  const btn = document.getElementById("theme-btn");
  if (document.body.classList.contains("dark-theme")) {
    btn.innerText = "☀️ Светлая тема"; localStorage.setItem("sudokuTheme", "dark"); 
  } else {
    btn.innerText = "🌙 Темная тема"; localStorage.setItem("sudokuTheme", "light"); 
  }
}

if (localStorage.getItem("sudokuTheme") === "dark") {
  document.body.classList.add("dark-theme"); document.getElementById("theme-btn").innerText = "☀️ Светлая тема";
}