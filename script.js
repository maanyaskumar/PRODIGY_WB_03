/* Minecraft Tic-Tac-Toe with AI (Minimax), scoreboard, confetti, trophy popup.
   Uses local images if available in /images, else falls back to online URLs.
*/

/* ---- DOM ---- */
const cells = Array.from(document.querySelectorAll('.cell'));
const boardEl = document.getElementById('board');
const modeEl = document.getElementById('mode');
const restartBtn = document.getElementById('restart');
const statusEl = document.getElementById('status');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDEl = document.getElementById('scoreD');
const confettiCanvas = document.getElementById('confetti-canvas');
const trophyPopup = document.getElementById('trophy-popup');
const confettiCtx = confettiCanvas.getContext ? confettiCanvas.getContext('2d') : null;

/* ---- Canvas sizing ---- */
function sizeCanvas(){
  if (!confettiCtx) return;
  confettiCanvas.width = innerWidth;
  confettiCanvas.height = innerHeight;
}
sizeCanvas();
addEventListener('resize', sizeCanvas);

/* ---- Game state ---- */
let board;            // array 9
let current = 'X';
let running = true;
let vsAI = true;
let scores = { X:0, O:0, D:0 };

/* winning lines */
const LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

/* init */
function init(){
  board = Array(9).fill('');
  current = 'X';
  running = true;
  vsAI = (modeEl.value === 'pvai');
  cells.forEach(c=>{
    c.textContent = '';
    c.classList.remove('x','o');
    c.disabled = false;
  });
  setStatus(`${vsAI ? 'You (X)' : 'Player X'}'s turn`);
}
init();

/* set status */
function setStatus(text){
  statusEl.textContent = `Mode: ${modeEl.options[modeEl.selectedIndex].text} — ${text}`;
}

/* click handler */
cells.forEach(c => c.addEventListener('click', e=>{
  const idx = +e.currentTarget.dataset.i;
  if (!running || board[idx]) return;
  playMove(idx, current);
  afterMove();
}));

/* play move */
function playMove(idx, token){
  board[idx] = token;
  const cell = cells[idx];
  cell.textContent = token;
  cell.classList.add(token.toLowerCase());
  cell.disabled = true;
}

/* after move logic */
function afterMove(){
  const res = checkResult(board);
  if (res){
    endGame(res);
    return;
  }
  if (vsAI && current === 'X'){
    setStatus('AI is thinking…');
    // small UX delay
    disableBoard(true);
    setTimeout(()=>{
      const aiIdx = bestMove(board, 'O');
      playMove(aiIdx, 'O');
      disableBoard(false);
      const res2 = checkResult(board);
      if (res2) { endGame(res2); return; }
      current = 'X';
      setStatus("Your (X) turn");
    }, 350);
  } else {
    // switch turn
    current = current === 'X' ? 'O' : 'X';
    setStatus(`${current === 'X' ? (vsAI ? 'You (X)' : 'Player X') + '’s turn' : (vsAI ? 'AI (O)‘s turn' : 'Player O’' + 's turn')}`);
  }
}

/* disable board */
function disableBoard(flag){
  cells.forEach((c,i)=> c.disabled = flag || !!board[i]);
}

/* check result */
function checkResult(b){
  for (const [a,b1,c] of LINES){
    if (b[a] && b[a] === b[b1] && b[a] === b[c]) return {type:'win', winner:b[a], line:[a,b1,c]};
  }
  if (b.every(v=>v)) return {type:'draw'};
  return null;
}

/* end game */
function endGame(res){
  running = false;
  disableBoard(true);
  if (res.type === 'draw'){
    setStatus("It's a draw.");
    scores.D++;
    scoreDEl.textContent = scores.D;
    flashDraw();
    return;
  }

  const w = res.winner;
  if (!vsAI){
    setStatus(`Player ${w} wins!`);
    scores[w]++;
    updateScores();
    showWinEffects(w);
  } else {
    if (w === 'X'){
      setStatus("You win! 🎉");
      scores.X++;
      updateScores();
      showWinEffects('X');
    } else {
      setStatus("better luck next time");
      statusEl.style.color = 'var(--lose, #ff4b5c)';
      scores.O++;
      updateScores();
      showWinEffects('O', false); // losing: do not confetti? spec says confetti both modes — we will show trophy/confetti but show red text
    }
  }
}

/* update scoreboard */
function updateScores(){
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDEl.textContent = scores.D;
  // reset status color after a bit
  setTimeout(()=> statusEl.style.color = '', 1600);
}

/* show win effects: confetti + trophy popup */
function showWinEffects(winner, showConfetti=true){
  // play confetti (aesthetic pixel confetti)
  if (confettiCtx) {
    runConfetti();
  }
  // pop trophy
  trophyPopup.classList.add('show');
  setTimeout(()=> trophyPopup.classList.remove('show'), 2400);
}

/* flash draw effect */
function flashDraw(){
  // small pulse
  boardEl.animate([{transform:'scale(1)'},{transform:'scale(1.02)'},{transform:'scale(1)'}],{duration:700});
}

/* restart */
restartBtn.addEventListener('click', ()=>{
  init();
});
modeEl.addEventListener('change', ()=>{
  init();
  document.getElementById('modeLabel').textContent = modeEl.options[modeEl.selectedIndex].text;
});

/* ===== Minimax AI (perfect) ===== */
function bestMove(b, ai='O'){
  const human = ai === 'X' ? 'O' : 'X';
  let bestScore = -Infinity, move = -1;
  for (let i=0;i<9;i++){
    if (!b[i]){
      b[i] = ai;
      const sc = minimax(b, 0, false, ai, human);
      b[i] = '';
      if (sc > bestScore){ bestScore = sc; move = i; }
    }
  }
  return move;
}
function minimax(b, depth, isMax, ai, human){
  const res = checkResult(b);
  if (res){
    if (res.type === 'win') return res.winner === ai ? 10-depth : depth-10;
    return 0;
  }
  if (isMax){
    let best = -Infinity;
    for (let i=0;i<9;i++) if (!b[i]){
      b[i] = ai;
      best = Math.max(best, minimax(b, depth+1, false, ai, human));
      b[i] = '';
    }
    return best;
  } else {
    let best = Infinity;
    for (let i=0;i<9;i++) if (!b[i]){
      b[i] = human;
      best = Math.min(best, minimax(b, depth+1, true, ai, human));
      b[i] = '';
    }
    return best;
  }
}

/* ===== Confetti particles (pixel style) ===== */
let particles = [];
let confettiRunning = false;
function runConfetti(){
  if (!confettiCtx) return;
  particles = [];
  const count = Math.floor(Math.min(360, innerWidth / 2));
  for (let i=0;i<count;i++){
    particles.push({
      x: innerWidth/2,
      y: innerHeight/2 - 40,
      vx: (Math.random() - 0.5) * (6 + Math.random()*8),
      vy: (Math.random()*-7) - 3,
      g: 0.18 + Math.random()*0.12,
      life: 120 + Math.random()*80,
      size: 4 + Math.random()*6,
      color: ['#7bd389','#ffd166','#6ee7b7','#b7f0ff'][Math.floor(Math.random()*4)]
    });
  }
  if (!confettiRunning){
    confettiRunning = true;
    confettiLoop();
  }
}
function confettiLoop(){
  if (!confettiCtx) return;
  confettiCtx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
  let alive = 0;
  for (const p of particles){
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--;
    if (p.life > 0){
      alive++;
      confettiCtx.globalAlpha = Math.max(0, p.life/200);
      confettiCtx.fillStyle = p.color;
      // draw small square (pixel confetti)
      confettiCtx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
      // slight rotation trail
      confettiCtx.fillRect(p.x - p.size/2 + 2, p.y - p.size/2 + 4, Math.max(1, p.size/2), Math.max(1, p.size/2));
    }
  }
  if (alive>0) requestAnimationFrame(confettiLoop);
  else { confettiCtx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height); confettiRunning = false; }
}

/* ---- Preload optional images into cells (local images or online fallback) ---- */
const xImgSrc = 'images/x-block.png'; // local
const oImgSrc = 'images/o-block.png'; // local
// if you want to show images inside cells instead of text, uncomment below in playMove:
// let img = new Image(); img.src = xImgSrc; img.onerror = ()=>img.src='https://i.imgur.com/8YW2G8k.png'; cell.appendChild(img);

/* Export init to global if needed */
window.initTic = init;
