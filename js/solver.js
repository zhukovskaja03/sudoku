// Конвертеры для 16x16 (A = 10, G = 16)
function valToChar(v) { 
  return v <= 9 ? v.toString() : String.fromCharCode(55 + v); 
}

function charToVal(c) {
  if (!c) return 0;
  let up = c.toString().toUpperCase();
  if (up >= '1' && up <= '9') return parseInt(up);
  if (up >= 'A' && up <= 'G') return up.charCodeAt(0) - 55;
  return 0;
}

function isValid(board, r, c, val, size, boxW, boxH) {
  for (let i = 0; i < size; i++) {
    if (board[r][i] === val || board[i][c] === val) return false;
  }
  const br = Math.floor(r / boxH) * boxH;
  const bc = Math.floor(c / boxW) * boxW;
  for (let i = 0; i < boxH; i++) {
    for (let j = 0; j < boxW; j++) {
      if (board[br + i][bc + j] === val) return false;
    }
  }
  return true;
}

function solve(board, size, boxW, boxH) {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === 0) {
        let numbers = Array.from({length: size}, (_, i) => i + 1).sort(() => Math.random() - 0.5);
        for (let val of numbers) {
          if (isValid(board, r, c, val, size, boxW, boxH)) {
            board[r][c] = val;
            if (solve(board, size, boxW, boxH)) return true;
            board[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function countSolutions(board, size, boxW, boxH) {
  let count = 0;
  function backtrack() {
    if (count > 1) return;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (board[r][c] === 0) {
          for (let val = 1; val <= size; val++) {
            if (isValid(board, r, c, val, size, boxW, boxH)) {
              board[r][c] = val;
              backtrack();
              board[r][c] = 0;
            }
          }
          return;
        }
      }
    }
    count++;
  }
  backtrack();
  return count;
}