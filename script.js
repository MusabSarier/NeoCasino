// =============================================================================
// NEON CASINO PREMIUM - MAIN SCRIPT
// =============================================================================
// This file handles all the game logic, state management, and UI updates.
// It uses a single global state object to track the user's progress.

// --- STATE MANAGEMENT ---
// Holds all dynamic data for the application.
// Changes to this object are saved to localStorage.
let state = {
  balance: 100000, // User's current money. Starts at $100k.
  debt: 0,         // Amount borrowed from the bank.
  loanCount: 0,    // Number of active loans (max 3).
  xp: 0,           // Experience points for leveling up.
  level: 1,        // Current user level.
  currentGame: null, // ID of the currently open game.
  
  // -- Game Specific States --
  blackjack: { player: [], dealer: [], deck: [], active: false },
  crash: { multiplier: 1.0, active: false, interval: null },
  slots: { active: false },
  mines: { active: false, grid: [], revealed: [], gems: 0, bet: 0, count: 3 },
  plinko: { active: false },
  dice: { active: false },
  coinflip: { active: false }
};

// --- GAME CONFIGURATION ---
// Metadata for each game: Title, Icon, potential Payout, and Description.
const GAMES = {
  blackjack: { title: "Blackjack", icon: "🃏", payout: "2.0x", desc: "Le 21 mythique. Battez la banque ou perdez tout." },
  roulette: { title: "Roulette", icon: "🎡", payout: "2x-36x", desc: "La roue tourne. Votre destin s'arrête sur une couleur." },
  slots: { title: "Slots Premium", icon: "🎰", payout: "Max 50x", desc: "Alignement cosmique de symboles néon." },
  crash: { title: "Rocket Crash", icon: "🚀", payout: "Illimité", desc: "Volez vers la lune, mais sautez avant l'impact." },
  mines: { title: "Neon Mines", icon: "💣", payout: "Progressif", desc: "Déminez la grille spatiale sans toucher de bombe." },
  plinko: { title: "Plinko Drop", icon: "🟢", payout: "0.2x-10x", desc: "Labyrinthe de pins. La bille choisit votre gain." },
  dice: { title: "Dice Roll", icon: "🎲", payout: "Variable", desc: "Prédisez le score et multipliez vos fonds." },
  coinflip: { title: "Virtual Coin", icon: "🤞", payout: "2.0x", desc: "Le duel ultime. Pile ou Face ?" }
};

// --- Initialization ---
window.onload = () => {
  loadState();
  updateUI();
};

// Loads data from localStorage to persist progress across reloads.
function loadState() {
  const saved = localStorage.getItem("neon_casino_ultra");
  if (saved) {
    const data = JSON.parse(saved);
    // Use saved data or fallback to defaults
    state.balance = data.balance ?? 100000;
    if (state.balance === 0) state.balance = 100000;
    state.debt = data.debt ?? 0;
    state.loanCount = data.loanCount ?? 0;
    state.xp = data.xp ?? 0;
    state.level = data.level ?? 1;
  }
}

// Saves the current state to localStorage.
// Should be called after every balance change.
function saveState() {
  localStorage.setItem("neon_casino_ultra", JSON.stringify({
    balance: state.balance, debt: state.debt, loanCount: state.loanCount, xp: state.xp, level: state.level
  }));
}

// Updates all visual elements in the Header (Balance, XP, Debt).
function updateUI() {
  // Update Balance
  document.getElementById("balance-display").textContent = `$${state.balance.toLocaleString()}`;
  
  // Update Debt Section
  const debtGroup = document.getElementById("debt-group");
  const debtDisp = document.getElementById("debt-display");
  const repayBtn = document.getElementById("repay-btn");
  const loanBtn = document.getElementById("loan-btn");

  if (state.debt > 0) {
    debtGroup.style.display = "flex";
    debtDisp.textContent = `$${state.debt.toLocaleString()}`;
    repayBtn.style.display = "block";
  } else {
    debtGroup.style.display = "none";
    repayBtn.style.display = "none";
  }

  // Update Loan Button
  loanBtn.textContent = `EMPRUNT ($1K) [${state.loanCount}/3]`;
  loanBtn.disabled = state.loanCount >= 3;

  // Update XP Bar
  const xpNext = state.level * 500;
  document.getElementById("xp-fill").style.width = `${(state.xp/xpNext)*100}%`;
  document.getElementById("level-badge").textContent = `NIVEAU ${state.level}`;

  // Update In-Game Balance if visible
  const inGameBal = document.getElementById("ingame-balance");
  if (inGameBal) inGameBal.textContent = `$${state.balance.toLocaleString()}`;
}

// --- Systems ---
function showToast(msg, type = "info") {
  const cont = document.getElementById("toast-container");
  const t = document.createElement("div");
  t.className = "toast-premium";
  t.style.borderColor = type === "success" ? "var(--neon-green)" : (type === "error" ? "var(--neon-red)" : "var(--neon-cyan)");
  t.innerHTML = `<strong style="font-size:14px; text-transform:uppercase; letter-spacing:1px;">${msg}</strong>`;
  cont.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translateX(20px)"; setTimeout(() => t.remove(), 500); }, 3000);
}

function takeLoan() {
  if (state.loanCount >= 3) return showToast("Limite de prêt atteinte !", "error");
  state.balance += 1000;
  state.debt += 1000;
  state.loanCount++;
  showToast("Dette enregistrée : $1,000", "success");
  updateUI(); saveState();
}

function repayLoan() {
  if (state.balance < state.debt) return showToast("Fonds insuffisants", "error");
  state.balance -= state.debt;
  state.debt = 0;
  state.loanCount = 0; // Reset count upon full repayment
  showToast("Dette remboursée !", "success");
  updateUI(); saveState();
}

function checkAutoRepay() { 
  if (state.debt > 0 && state.balance >= state.debt * 2) {
    state.balance -= state.debt;
    state.debt = 0;
    state.loanCount = 0;
    showToast("Dette prélevée sur vos gains !", "info");
    updateUI(); saveState();
  }
}

// --- Navigation ---
function openGame(id) {
  state.currentGame = id;
  const overlay = document.getElementById("game-overlay");
  overlay.style.display = "flex";
  renderIntro(id);
}

function renderIntro(id) {
  const g = GAMES[id];
  document.getElementById("game-content").innerHTML = `
    <div style="text-align:center; animation: fadeIn 0.6s;">
      <div style="font-size:120px; margin-bottom:20px;">${g.icon}</div>
      <h2 style="font-size:50px; font-family:'Space Grotesk'; letter-spacing:5px;">${g.title.toUpperCase()}</h2>
      <p style="color:var(--text-muted); margin:25px 0; max-width:550px; line-height:1.7;">${g.desc}</p>
      <div style="background:rgba(255,255,255,0.03); padding:25px; border-radius:25px; border:1px solid var(--glass-border); margin-bottom:40px;">
        <span style="font-size:12px; color:var(--text-muted); text-transform:uppercase;">Gain Max</span><br>
        <strong style="font-size:32px; color:var(--neon-cyan); font-family:'Space Grotesk'">${g.payout}</strong>
      </div>
      <button class="btn-premium" onclick="initGameContent('${id}')">LANCER LA SESSION</button>
    </div>
  `;
}

function closeGame() {
  if (state.crash.interval) clearInterval(state.crash.interval);
  document.getElementById("game-overlay").style.display = "none";
}

function initGameContent(id) {
  const cont = document.getElementById("game-content");
  cont.innerHTML = `
    <div style="position:absolute; top:40px; left:40px; background:rgba(255,255,255,0.03); padding:10px 25px; border-radius:30px; border:1px solid var(--glass-border);">
      <span style="font-size:11px; color:var(--text-muted);">SESSION ACTUELLE</span><br>
      <strong id="ingame-balance" style="color:var(--neon-green); font-family:'Space Grotesk'; font-size:20px;">$${state.balance.toLocaleString()}</strong>
    </div>
    <div id="game-logic-area" style="width:100%; display:flex; flex-direction:column; align-items:center; margin-top:40px;"></div>
  `;
  
  const area = document.getElementById("game-logic-area");
  if (id === 'crash') startCrash(area);
  else if (id === 'slots') startSlots(area);
  else if (id === 'coinflip') startCoinFlip(area);
  else if (id === 'dice') startDice(area);
  else if (id === 'mines') startMines(area);
  else if (id === 'plinko') startPlinko(area);
  else if (id === 'blackjack') startBlackjack(area);
  else if (id === 'roulette') startRoulette(area);
  else area.innerHTML = `<h2 style="color:var(--text-muted); opacity:0.3; margin-top:100px;">Bientôt disponible...</h2>`;
}

// =============================================================================
// GAME LOGIC SECTIONS
// =============================================================================

// --- 1. ROCKET CRASH ---
// A multiplier game where the user must cash out before the rocket crashes.
function startCrash(area) {
  area.innerHTML = `
    <h3 style="letter-spacing:10px; opacity:0.3; margin-bottom:20px;">CRASH</h3>
    <div class="crash-area" id="crash-area">
      <div id="c-mult" class="crash-mult-val">1.00x</div>
      <div id="c-rocket" class="rocket-svg" style="font-size:60px;">🚀</div>
    </div>
    <div id="c-controls" style="display:flex; gap:20px;">
      <div style="display:flex; flex-direction:column; gap:5px;">
        <span class="stat-label">MISE</span>
        <input type="number" id="c-bet" class="input-premium" value="100">
      </div>
      <button class="btn-premium" onclick="runCrash()" style="align-self: flex-end;">DÉCOLLAGE</button>
    </div>
  `;
}

function spawnSmoke(x, y) {
  const area = document.getElementById("crash-area");
  if (!area) return;
  const s = document.createElement("div");
  s.className = "smoke";
  s.style.left = x + "px";
  s.style.top = y + "px";
  area.appendChild(s);
  setTimeout(() => s.remove(), 1000);
}

function runCrash() {
  const bet = parseInt(document.getElementById("c-bet").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; state.crash.active = true; state.crash.multiplier = 1.0;
  updateUI();
  
  document.getElementById("c-controls").innerHTML = `<button class="btn-premium" style="width:300px; background:var(--neon-pink)" onclick="cashoutCrash(${bet})">ENCAISSER</button>`;
  
  const crashPoint = (Math.random() < 0.1) ? 1.0 : (Math.random() * 8 + 1.1).toFixed(2);
  const rocket = document.getElementById("c-rocket");
  const multEl = document.getElementById("c-mult");

  let startTime = Date.now();

  state.crash.interval = setInterval(() => {
    let elapsed = (Date.now() - startTime) / 1000;
    state.crash.multiplier = 1 + (Math.pow(elapsed, 1.5) * 0.1);
    const m = state.crash.multiplier.toFixed(2);
    multEl.textContent = m + "x";
    
    if (state.crash.multiplier > 2) multEl.style.color = "var(--neon-yellow)";
    if (state.crash.multiplier > 5) multEl.style.color = "var(--neon-pink)";

    const areaWidth = 800;
    const areaHeight = 380;
    const posX = 30 + (elapsed * 30);
    const posY = areaHeight - 60 - (Math.pow(elapsed, 1.8) * 10);
    
    rocket.style.left = posX + "px";
    rocket.style.top = posY + "px";
    rocket.style.transform = `rotate(${-20 - (elapsed * 5)}deg)`;

    if (Math.random() > 0.5) spawnSmoke(posX + 10, posY + 40);
    
    if (parseFloat(m) >= parseFloat(crashPoint) || posX > areaWidth - 100 || posY < 50) {
      clearInterval(state.crash.interval);
      state.crash.active = false;
      multEl.style.color = "var(--neon-red)";
      multEl.textContent = "EXPLOSION !";
      rocket.textContent = "💥";
      rocket.style.fontSize = "80px";
      addXP(bet / 10);
      checkAutoRepay(); saveState();
      setTimeout(() => startCrash(document.getElementById("game-logic-area")), 2000);
    }
  }, 50);
}

function cashoutCrash(bet) {
  if (!state.crash.active) return;
  clearInterval(state.crash.interval);
  const win = Math.floor(bet * state.crash.multiplier);
  state.balance += win; state.crash.active = false;
  showToast(`REMPORTÉ : $${win.toLocaleString()}`, "success");
  addXP(win / 10);
  checkAutoRepay(); saveState(); updateUI();
  startCrash(document.getElementById("game-logic-area"));
}

// --- 2. SLOTS ---
// A classic 3-reel slot machine.
// Symbols are randomized, and payouts depend on alignment.
const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "⭐", "💎", "🎰"];
let currentSlotSymbols = ["💎", "💎", "💎"];

function startSlots(area) {
  area.innerHTML = `
    <h3 style="letter-spacing:10px; opacity:0.3; margin-bottom:20px;">JACKPOT SLOTS</h3>
    <div class="reels-wrapper">
      <div class="reel-box" id="reel-0"></div>
      <div class="reel-box" id="reel-1"></div>
      <div class="reel-box" id="reel-2"></div>
    </div>
    <div style="display:flex; gap:20px;">
      <div style="display:flex; flex-direction:column; gap:5px;">
        <span class="stat-label">MISE</span>
        <input type="number" id="s-bet" class="input-premium" value="100">
      </div>
      <button class="btn-premium" id="s-btn" onclick="runSlots()" style="align-self: flex-end;">SPIN</button>
    </div>
  `;
  // Initial display using stored current symbols
  for(let i=0; i<3; i++) {
    const reel = document.getElementById(`reel-${i}`);
    reel.innerHTML = `<div class="reel-strip" style="transform: translateY(0);"><div class="reel-symbol">${currentSlotSymbols[i]}</div></div>`;
  }
}

function runSlots() {
  const bet = parseInt(document.getElementById("s-bet").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; updateUI();

  const results = [];
  document.getElementById("s-btn").disabled = true;

  for(let i=0; i<3; i++) {
    const reel = document.getElementById(`reel-${i}`);
    const finalSym = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
    const prevSym = currentSlotSymbols[i];
    results.push(finalSym);
    currentSlotSymbols[i] = finalSym; // Update for next time

    let stripHTML = `<div class="reel-strip" id="strip-${i}">`;
    stripHTML += `<div class="reel-symbol">${prevSym}</div>`;
    for(let j=0; j<20; j++) {
      stripHTML += `<div class="reel-symbol">${SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]}</div>`;
    }
    stripHTML += `<div class="reel-symbol">${finalSym}</div>`;
    stripHTML += `</div>`;
    
    reel.innerHTML = stripHTML;
    
    const strip = document.getElementById(`strip-${i}`);
    setTimeout(() => {
      strip.style.transform = `translateY(-${(21 * 180)}px)`;
    }, 50 + (i * 100)); // Staggered start
  }

  setTimeout(() => {
    let win = 0;
    const [a, b, c] = results;
    if (a === b && b === c) {
      if (a === "🎰") win = bet * 50;
      else if (a === "💎") win = bet * 25;
      else win = bet * 10;
    }
    else if (a === b || b === c || a === c) win = Math.floor(bet * 1.5);
    
    if (win > 0) {
      state.balance += win; showToast(`GAGNÉ : $${win.toLocaleString()}`, "success");
      addXP(win / 5);
    }
    document.getElementById("s-btn").disabled = false;
    checkAutoRepay(); saveState(); updateUI();
  }, 3800);
}

// --- 3. COIN FLIP 3D ---
// A purely 50/50 game with a 3D CSS animation.
// Users bet on Heads (Coin) or Tails (Alien).
function startCoinFlip(area) {
  area.innerHTML = `
    <div class="coin-box"><div class="coin-inner" id="coin"><div class="coin-side coin-heads">1</div><div class="coin-side coin-tails">👽</div></div></div>
    <div style="display:flex; flex-direction:column; gap:20px; align-items:center;">
      <div style="display:flex; flex-direction:column; gap:5px; width: 100%;">
        <span class="stat-label">MISE</span>
        <input type="number" id="cf-bet" class="input-premium" value="100" style="width: 100%;">
      </div>
      <div style="display:flex; gap:15px;">
        <button class="btn-premium" onclick="runFlip('heads')" id="cf-heads">PILE (COIN)</button>
        <button class="btn-premium" style="background:var(--neon-purple)" onclick="runFlip('tails')" id="cf-tails">FACE (ALIEN)</button>
      </div>
    </div>
  `;
}

function runFlip(side) {
  const bet = parseInt(document.getElementById("cf-bet").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; updateUI();
  
  const coin = document.getElementById("coin");
  const headsBtn = document.getElementById("cf-heads");
  const tailsBtn = document.getElementById("cf-tails");
  headsBtn.disabled = tailsBtn.disabled = true;

  const win = Math.random() < 0.5;
  const rot = win ? (side === 'heads' ? 3600 : 3780) : (side === 'heads' ? 3780 : 3600);
  
  coin.style.transform = `rotateY(${rot}deg)`;
  
  setTimeout(() => {
    if (win) {
      const payout = bet * 2;
      state.balance += payout; 
      showToast(`VICTOIRE ! +$${payout.toLocaleString()}`, "success");
      addXP(payout / 5);
    } else {
      showToast("TENTATIVE ÉCHOUÉE", "error");
    }
    headsBtn.disabled = tailsBtn.disabled = false;
    checkAutoRepay(); saveState(); updateUI();
  }, 2500);
}

// --- 4. MINES ---
// A strategic game where users reveal tiles.
// Avoiding mines increases the multiplier. They can cash out any time.
function startMines(area) {
  area.innerHTML = `
    <div id="m-config" style="display:flex; flex-direction:column; gap:20px; align-items:center;">
        <div style="display:flex; gap:20px;">
          <div><span class="stat-label">MISE</span><br><input type="number" id="m-bet" class="input-premium" value="100"></div>
          <div><span class="stat-label">MINES</span><br><input type="number" id="m-cnt" class="input-premium" value="3" min="1" max="20"></div>
        </div>
        <button class="btn-premium" onclick="initMinesGrid()">GÉNÉRER GRILLE</button>
    </div>
    <div id="m-display" style="display:none; flex-direction:column; align-items:center;">
      <div id="m-grid" style="display:grid; grid-template-columns:repeat(5, 1fr); gap:12px; margin-bottom:30px;"></div>
      <button class="btn-premium" id="m-cash" onclick="cashoutMines()">ENCAISSER (x1.00)</button>
    </div>
  `;
}

function initMinesGrid() {
  const bet = parseInt(document.getElementById("m-bet").value);
  const cnt = parseInt(document.getElementById("m-cnt").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  
  state.balance -= bet; state.mines = { bet, count: cnt, gems: 0, active: true, grid: Array(25).fill('G'), revealed: Array(25).fill(false) };
  let placed = 0; while(placed < cnt) { let r = Math.floor(Math.random()*25); if(state.mines.grid[r]==='G'){state.mines.grid[r]='B'; placed++;} }
  
  document.getElementById("m-config").style.display = "none";
  const disp = document.getElementById("m-display"); disp.style.display = "flex";
  const grid = document.getElementById("m-grid"); grid.innerHTML = "";
  
  for(let i=0; i<25; i++) {
    const tile = document.createElement("div");
    tile.className = "mine-tile";
    tile.onclick = () => revealMine(i, tile);
    grid.appendChild(tile);
  }
  updateUI();
}

function revealMine(i, el) {
  if (!state.mines.active || state.mines.revealed[i]) return;
  state.mines.revealed[i] = true;
  if (state.mines.grid[i] === 'B') {
    el.innerHTML = "💣"; el.style.background = "var(--neon-red)";
    state.mines.active = false; showToast("BOOM !", "error");
    setTimeout(() => startMines(document.getElementById("game-logic-area")), 2000);
  } else {
    el.innerHTML = "💎"; el.style.background = "rgba(57, 255, 20, 0.1)"; el.style.borderColor = "var(--neon-green)";
    state.mines.gems++;
    let mult = 1.0; for(let j=0; j<state.mines.gems; j++) mult *= (25-j)/(25-state.mines.count-j);
    document.getElementById("m-cash").textContent = `ENCAISSER (x${(mult*0.98).toFixed(2)})`;
  }
}

function cashoutMines() {
  if (state.mines.gems === 0) return;
  let mult = 1.0; for(let j=0; j<state.mines.gems; j++) mult *= (25-j)/(25-state.mines.count-j);
  const win = Math.floor(state.mines.bet * mult * 0.98);
  state.balance += win; state.mines.active = false;
  showToast(`GAGNÉ : $${win}`, "success");
  checkAutoRepay(); saveState(); updateUI();
  startMines(document.getElementById("game-logic-area"));
}

// --- 5. DICE ---
// A probability game. Users set a target number (0-100) and bet if the roll will be higher/lower.
// (Currently simplified to "Roll Over" logic).
function startDice(area) {
  area.innerHTML = `
    <div style="font-size:120px; margin-bottom:30px; filter: drop-shadow(0 0 20px var(--neon-cyan));" id="d-res">🎲</div>
    <div style="width:100%; max-width:500px; background:rgba(255,255,255,0.03); padding:30px; border-radius:30px; border:1px solid var(--glass-border); text-align:center; margin-bottom:30px;">
      <span class="stat-label" style="font-size:14px;">PRÉDICTION : <strong id="d-val" style="color:var(--neon-cyan); font-size:24px;">50</strong></span>
      <input type="range" id="d-slider" min="5" max="95" value="50" class="slider-premium" oninput="document.getElementById('d-val').textContent=this.value">
      <div style="display:flex; justify-content:space-between; margin-top:10px; color:var(--text-muted); font-size:12px;"><span>MIN 5</span><span>MAX 95</span></div>
    </div>
    <div style="display:flex; gap:20px;">
      <div style="display:flex; flex-direction:column; gap:5px;">
        <span class="stat-label">MISE</span>
        <input type="number" id="d-bet" class="input-premium" value="100">
      </div>
      <button class="btn-premium" onclick="runDice()" style="align-self: flex-end;">LANCER</button>
    </div>
  `;
}

function runDice() {
  const bet = parseInt(document.getElementById("d-bet").value);
  const target = parseInt(document.getElementById("d-slider").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; updateUI(); 
  
  const resEl = document.getElementById("d-res");
  resEl.style.animation = "reelSpin 0.1s infinite";
  
  setTimeout(() => {
    resEl.style.animation = "none";
    const res = Math.floor(Math.random() * 100) + 1;
    resEl.textContent = res;
    if (res > target) {
      const win = Math.floor(bet * (100 / (100 - target)) * 0.98);
      state.balance += win; showToast(`SUCCÈS : $${win}`, "success");
    } else {
      showToast("ÉCHEC", "error");
    }
    checkAutoRepay(); saveState(); updateUI();
  }, 1000);
}

// --- 6. PLINKO (Physics Edition) ---
// A physics-simulated game where a ball falls through pegs into multiplier buckets.
// Uses Verlet-like integration for realistic gravity and collisions.

let plinkoRunning = false; // Flag to track if animations are active (optional usage)

function startPlinko(area) {
  area.innerHTML = `
    <div id="p-board" style="position:relative; width:100%; max-width:600px; height:450px; background:rgba(0,0,0,0.5); border-radius:15px; border:1px solid var(--glass-border); overflow:hidden; margin-bottom:30px; box-shadow: inset 0 0 20px rgba(0,0,0,0.5);"></div>
    <div style="display:flex; gap:20px; z-index:10; align-items: flex-end;">
      <div style="display:flex; flex-direction:column; gap:5px;">
        <span class="stat-label">MISE</span>
        <input type="number" id="p-bet" class="input-premium" value="100">
      </div>
      <button class="btn-premium" onclick="runPlinko()" style="height:50px;">LÂCHER LA BILLE</button>
    </div>
  `;
  
  const board = document.getElementById("p-board");
  
  // Define board configuration
  // We use a percentage-based layout for responsiveness, but simulate in pixels.
  const rows = 12; 
  state.plinko = state.plinko || {};
  state.plinko.pegs = [];
  
  // 1. Generate Pegs (Visuals & Data)
  for (let r = 2; r < rows; r++) {
    const pinsInRow = r + 1;
    const spacing = 8; // INCREASED SPACING to fill the board (was 5.5)
    const topPct = (r * 7) + 5; 
    const offset = ((pinsInRow - 1) * spacing) / 2;
    
    for (let c = 0; c < pinsInRow; c++) {
      const pin = document.createElement("div");
      pin.className = "plinko-peg";
      const leftPct = 50 - offset + (c * spacing);
      
      // Styling
      Object.assign(pin.style, {
        position: 'absolute',
        left: leftPct + '%',
        top: topPct + '%',
        width: '8px', // Slightly larger pegs
        height: '8px',
        background: '#fff',
        borderRadius: '50%',
        boxShadow: '0 0 8px rgba(255,255,255,0.6)'
      });
      
      board.appendChild(pin);
      state.plinko.pegs.push({ x: leftPct, y: topPct });
    }
  }
  
  // 2. Generate Buckets (Multipliers)
  const multipliers = [10, 3, 1.5, 0.5, 0.2, 0.5, 1.5, 3, 10];
  state.plinko.multipliers = multipliers;
  
  const bucketW = 100 / multipliers.length;
  multipliers.forEach((m, i) => {
    const b = document.createElement("div");
    // Color coding
    let color = "var(--text-muted)";
    let border = "rgba(255,255,255,0.1)";
    if (m >= 3) { color = "var(--neon-pink)"; border = "var(--neon-pink)"; }
    else if (m >= 1) { color = "var(--neon-green)"; border = "var(--neon-green)"; }
    else { color = "var(--neon-yellow)"; border = "rgba(255,255,0,0.3)"; }
    
    Object.assign(b.style, {
      position: 'absolute',
      bottom: '0',
      left: (i * bucketW) + '%',
      width: bucketW + '%',
      height: '30px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '11px',
      fontWeight: 'bold',
      color: '#fff',
      background: `linear-gradient(to top, ${border} 0%, transparent 100%)`,
      borderRight: '1px solid rgba(255,255,255,0.05)'
    });
    
    b.innerHTML = `<span style="color:${color}; text-shadow:0 0 5px ${color}">${m}x</span>`;
    board.appendChild(b);
  });
}

function runPlinko() {
  const betInput = document.getElementById("p-bet");
  const bet = parseInt(betInput.value);
  
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; 
  updateUI();

  const board = document.getElementById("p-board");
  const rect = board.getBoundingClientRect();
  const W = rect.width;
  const H = rect.height;

  // Create Ball Visual
  const ball = document.createElement("div");
  const ballSize = 12; // Slightly larger ball
  Object.assign(ball.style, {
    width: ballSize + 'px',
    height: ballSize + 'px',
    background: '#fff', 
    borderRadius: '50%',
    position: 'absolute',
    top: '0',
    left: '0', // FIX: Start at 0,0 so translation is absolute coordinates
    zIndex: '5',
    boxShadow: '0 0 10px var(--neon-cyan), 0 0 20px var(--neon-purple)' 
  });
  board.appendChild(ball);

  // Physics Simulation Variables
  const pegRad = 4; // Visual radius roughly (matches new size)
  const pegs = state.plinko.pegs.map(p => ({
    cx: (p.x / 100) * W,
    cy: (p.y / 100) * H,
    r: pegRad
  }));

  // Initial State - CENTERED DROP
  // Start slightly above the first peg row to ensure clean entry
  let pos = { x: W / 2, y: 10 }; 
  let vel = { x: 0, y: 0 }; // Start with 0 velocity
  
  // Add a TINY random offset to x so it doesn't balance perfectly on the first pin every time
  // But keep it very small so it looks like it drops from center
  pos.x += (Math.random() - 0.5) * 2; 
  
  const gravity = 0.25;      
  const friction = 0.99;     
  const restitution = 0.5;   // Slightly less bouncy to keep control
  const collisionRad = (ballSize / 2) + pegRad;

  function step() {
    // 1. Apply Forces
    vel.y += gravity;
    vel.x *= friction;
    
    // 2. Move
    pos.x += vel.x;
    pos.y += vel.y;
    
    // 3. Wall Collisions (Left/Right)
    if (pos.x < ballSize/2) {
      pos.x = ballSize/2;
      vel.x *= -0.8;
    } else if (pos.x > W - ballSize/2) {
      pos.x = W - ballSize/2;
      vel.x *= -0.8;
    }

    // 4. Peg Collisions
    for (const peg of pegs) {
      // Fast bounding box check first
      if (Math.abs(pos.x - peg.cx) > collisionRad + 2 || Math.abs(pos.y - peg.cy) > collisionRad + 2) continue;

      const dx = pos.x - peg.cx;
      const dy = pos.y - peg.cy;
      const distSq = dx*dx + dy*dy;
      const minDist = collisionRad;
      
      if (distSq < minDist * minDist) {
        // HIT!
        const dist = Math.sqrt(distSq);
        const nx = dx / dist; // Normal X
        const ny = dy / dist; // Normal Y
        
        // Exact correction to surface
        const overlap = minDist - dist;
        pos.x += nx * overlap;
        pos.y += ny * overlap;
        
        // Reflect Velocity
        // v' = v - 2(v.n)n
        const dot = vel.x * nx + vel.y * ny;
        vel.x = vel.x - 2 * dot * nx;
        vel.y = vel.y - 2 * dot * ny;
        
        // Add Energy/Chaos (prevent sticking)
        vel.x *= restitution;
        vel.y *= restitution;
        
        // Add a little randomness to make it fun and scatter
        vel.x += (Math.random() - 0.5) * 1.5; 
        
        // Visual Pop (optional: could flash the peg)
      }
    }

    // 5. Update Visuals
    ball.style.transform = `translate(${pos.x - ballSize/2}px, ${pos.y - ballSize/2}px)`;

    // 6. Check Win Condition
    // The bucket area starts at bottom 30px
    if (pos.y > H - 30) {
      // Determine bucket index based on X position
      const bCount = state.plinko.multipliers.length;
      const bWidth = W / bCount;
      let bIdx = Math.floor(pos.x / bWidth);
      if (bIdx < 0) bIdx = 0;
      if (bIdx >= bCount) bIdx = bCount - 1;
      
      const multiplier = state.plinko.multipliers[bIdx];
      const win = Math.floor(bet * multiplier);
      
      state.balance += win;
      if(win > 0) addXP(win/10);
      
      // Visual Feedback
      showToast(`x${multiplier} - ${win > 0 ? 'GAGNÉ' : 'RÉCUPÉRÉ'} $${win}`, multiplier >= 1 ? 'success' : 'info');
      checkAutoRepay();
      saveState();
      updateUI();
      
      // Fade out ball
      ball.style.transition = "opacity 0.5s";
      ball.style.opacity = "0";
      setTimeout(() => ball.remove(), 500);
      return; // Stop loop
    }

    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function addXP(amount) {
  state.xp += Math.max(10, Math.floor(amount));
  const xpNext = state.level * 500;
  if (state.xp >= xpNext) {
    state.xp -= xpNext;
    state.level++;
    showToast(`NIVEAU SUPÉRIEUR : ${state.level} ! ✨`, "success");
  }
  updateUI();
  saveState();
}

// --- 7. BLACKJACK ---
// Standard Blackjack rules with a Dealer and Player.
// Dealer stands on 17. Blackjack pays 2.5x. Normal win pays 2x.
function startBlackjack(area) {
  area.innerHTML = `
    <div style="width:100%; display:flex; flex-direction:column; align-items:center; gap:30px;">
      <div id="dealer-area" style="display:flex; flex-direction:column; align-items:center; gap:10px;">
        <span class="stat-label">BANQUE (<span id="dealer-total">?</span>)</span>
        <div id="dealer-hand" style="display:flex; gap:10px; min-height:120px;"></div>
      </div>
      <div id="bj-msg" style="font-size:28px; font-weight:800; color:var(--neon-cyan); height:40px; text-align:center; text-transform:uppercase; letter-spacing:2px;"></div>
      <div id="player-area" style="display:flex; flex-direction:column; align-items:center; gap:10px;">
        <div id="player-hand" style="display:flex; gap:10px; min-height:120px;"></div>
        <span class="stat-label">VOTRE MAIN (<span id="player-total">0</span>)</span>
      </div>
      <div id="bj-controls" style="display:flex; gap:20px;">
        <div style="display:flex; flex-direction:column; gap:5px;">
          <span class="stat-label" id="bj-bet-label">MISE</span>
          <input type="number" id="bj-bet" class="input-premium" value="100">
        </div>
        <button class="btn-premium" onclick="initBJ()" style="align-self: flex-end;">DISTRIBUER</button>
      </div>
    </div>
  `;
}

function initBJ() {
  const bet = parseInt(document.getElementById("bj-bet").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet;
  state.blackjack = { deck: createDeck(), player: [], dealer: [], bet, active: true };
  
  // Clear message
  document.getElementById("bj-msg").textContent = "";

  // Initial Deal
  state.blackjack.player.push(state.blackjack.deck.pop(), state.blackjack.deck.pop());
  state.blackjack.dealer.push(state.blackjack.deck.pop(), state.blackjack.deck.pop());
  
  updateBJUI();
  updateUI();
  
  const pVal = getHandVal(state.blackjack.player);
  const dVal = getHandVal(state.blackjack.dealer);

  if (pVal === 21) {
    if (dVal === 21) endBJ("ÉGALITÉ (BLACKJACK !)");
    else endBJ("BLACKJACK !");
  }
}

function updateBJUI(hideDealer = true) {
  const dHand = document.getElementById("dealer-hand");
  const pHand = document.getElementById("player-hand");
  const ctrl = document.getElementById("bj-controls");
  const dTotal = document.getElementById("dealer-total");
  const pTotal = document.getElementById("player-total");
  
  // Render cards
  dHand.innerHTML = renderCard(state.blackjack.dealer[0]) + (hideDealer ? renderCard({}, true) : renderCard(state.blackjack.dealer[1]));
  if (!hideDealer && state.blackjack.dealer.length > 2) {
    for(let i=2; i<state.blackjack.dealer.length; i++) dHand.innerHTML += renderCard(state.blackjack.dealer[i]);
  }
  
  pHand.innerHTML = state.blackjack.player.map(c => renderCard(c)).join("");
  
  // Update totals
  const pVal = getHandVal(state.blackjack.player);
  pTotal.textContent = pVal;
  
  if (hideDealer) {
    const firstVal = state.blackjack.dealer[0].v;
    let displayVal = firstVal === "A" ? 11 : (["J", "Q", "K"].includes(firstVal) ? 10 : firstVal);
    dTotal.textContent = displayVal + " + ?";
  } else {
    dTotal.textContent = getHandVal(state.blackjack.dealer);
  }
  
  if (state.blackjack.active) {
    ctrl.innerHTML = `
      <button class="btn-premium" onclick="bjHit()" style="background:var(--neon-blue)">CARTE</button>
      <button class="btn-premium" onclick="bjStand()" style="background:var(--neon-pink)">RESTER</button>
    `;
  }
}

function bjHit() {
  if (!state.blackjack.active) return;
  state.blackjack.player.push(state.blackjack.deck.pop());
  updateBJUI();
  if (getHandVal(state.blackjack.player) > 21) endBJ("DÉPASSÉ !");
  else if (getHandVal(state.blackjack.player) === 21) bjStand();
}

function bjStand() {
  if (!state.blackjack.active) return;
  state.blackjack.active = false;
  
  // Reveal Dealer
  updateBJUI(false);
  
  // Dealer Turn logic with tiny delays
  function dealerHit() {
    let dVal = getHandVal(state.blackjack.dealer);
    const pVal = getHandVal(state.blackjack.player);
    
    if (dVal < 17) {
      setTimeout(() => {
        state.blackjack.dealer.push(state.blackjack.deck.pop());
        updateBJUI(false);
        dealerHit();
      }, 600);
    } else {
      checkWinner(dVal, pVal);
    }
  }
  
  dealerHit();
}

function checkWinner(dVal, pVal) {
  if (dVal > 21) endBJ("LA BANQUE DÉPASSE ! (GAGNÉ)");
  else if (pVal > dVal) endBJ("GAGNÉ !");
  else if (dVal > pVal) endBJ("PERDU");
  else endBJ("ÉGALITÉ");
}

function endBJ(msg) {
  state.blackjack.active = false;
  document.getElementById("bj-msg").textContent = msg;
  
  let payout = 0;
  if (msg === "GAGNÉ !") payout = state.blackjack.bet * 2;
  else if (msg.includes("GAGNÉ")) payout = state.blackjack.bet * 2; // Dealer busts
  else if (msg === "BLACKJACK !") payout = Math.floor(state.blackjack.bet * 2.5);
  else if (msg.includes("ÉGALITÉ")) payout = state.blackjack.bet;
  
  state.balance += payout;
  if (payout > state.blackjack.bet) {
    showToast(`GAGNÉ : $${payout.toLocaleString()}`, "success");
    addXP(payout / 5);
  } else if (payout > 0) {
    showToast("REMISÉ", "info");
  } else {
    showToast("PERDU", "error");
  }
  
  const ctrl = document.getElementById("bj-controls");
  ctrl.innerHTML = `<button class="btn-premium" onclick="startBlackjack(document.getElementById('game-logic-area'))" style="width:300px;">NOUVELLE MAIN</button>`;
  
  updateUI(); saveState();
}

// --- 8. ROULETTE (Premium) ---
// European Roulette simulation.
// Features a CSS Conic Gradient wheel and realistic betting options (Red/Black/Zero).
function startRoulette(area) {
  const slice = 360/37;
  let grad = "conic-gradient(";
  R_NUMS.forEach((n, i) => {
    const c = R_COLORS[n] === 'green' ? 'var(--neon-green)' : (R_COLORS[n] === 'red' ? '#e00' : '#111');
    grad += `${c} ${i*slice}deg ${(i+1)*slice}deg,`;
  });
  grad = grad.slice(0, -1) + ")";

  area.innerHTML = `
    <div style="display:flex; flex-direction:column; align-items:center; gap:30px;">
      <div style="position:relative; width:300px; height:300px; border-radius:50%; border:8px solid #333; box-shadow:0 0 50px rgba(0,0,0,0.5); overflow:hidden;">
        <div id="r-wheel" style="width:100%; height:100%; background:${grad}; border-radius:50%; transition:transform 4s cubic-bezier(0.1,0,0.1,1); transform:rotate(0deg);"></div>
        <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); width:0; height:0; border-left:10px solid transparent; border-right:10px solid transparent; border-top:20px solid #fff; z-index:10; filter:drop-shadow(0 4px 4px rgba(0,0,0,0.5));"></div>
        <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center;">
             <div style="width:220px; height:220px; border-radius:50%; border:1px dashed rgba(255,255,255,0.2);"></div>
        </div>
      </div>
      
      <div id="r-msg" style="height:40px; font-size:24px; font-weight:800; color:var(--neon-yellow); text-shadow:0 0 10px rgba(243,186,47,0.5);">FAITES VOS JEUX</div>

      <div style="display:flex; gap:15px; flex-wrap:wrap; justify-content:center;">
         <div style="width:100%; display:flex; justify-content:center; margin-bottom:10px;">
            <input type="number" id="r-bet" class="input-premium" value="100" style="width:150px;">
         </div>
         <button class="btn-premium" onclick="runRoulette('red')" style="background:#cc0000; flex:1; min-width:100px;">ROUGE (x2)</button>
         <button class="btn-premium" onclick="runRoulette('green')" style="background:var(--neon-green); flex:1; min-width:80px;">0 (x35)</button>
         <button class="btn-premium" onclick="runRoulette('black')" style="background:#111; border:1px solid #444; flex:1; min-width:100px;">NOIR (x2)</button>
      </div>
    </div>
  `;
}

function runRoulette(choice) {
  const bet = parseInt(document.getElementById("r-bet").value);
  if (bet > state.balance || bet < 1) return showToast("Mise invalide", "error");
  state.balance -= bet; updateUI(); 
  
  const wheel = document.getElementById("r-wheel");
  const msg = document.getElementById("r-msg");
  msg.textContent = "RIEN NE VA PLUS...";
  
  const outcomeIndex = Math.floor(Math.random() * 37);
  const outcomeNum = R_NUMS[outcomeIndex];
  const slice = 360/37;
  
  // Reset transform to 0 for smooth spin if needed, OR keep adding.
  // We'll just set it. current + 5 spins + offset
  const extraSpins = 5 * 360;
  // Calculate exact angle to put outcome at top (0deg). 
  // 0 is at 0-9.7deg (clockwise). To put it at top, -0deg.
  // Index i is at i*slice to (i+1)*slice. Center: (i+0.5)*slice.
  // To bring center to top (0), rotate -[(i+0.5)*slice].
  // Since CSS rotates clockwise, we want: 360 - (i+0.5)*slice.
  const targetRot = extraSpins + (360 - (outcomeIndex * slice) - (slice/2));
  
  wheel.style.transform = `rotate(${targetRot}deg)`;

  setTimeout(() => {
    const color = R_COLORS[outcomeNum];
    const colorName = color === 'green' ? 'VERT' : (color === 'red' ? 'ROUGE' : 'NOIR');
    
    let win = 0;
    if (choice === 'red' && color === 'red') win = bet * 2;
    if (choice === 'black' && color === 'black') win = bet * 2;
    if (choice === 'green' && color === 'green') win = bet * 35;
    
    msg.textContent = `RÉSULTAT : ${outcomeNum} ${colorName}`;
    msg.style.color = color === 'red' ? 'var(--neon-red)' : (color === 'green' ? 'var(--neon-green)' : '#fff');
    
    if (win > 0) {
      state.balance += win; 
      showToast(`GAGNÉ : $${win.toLocaleString()}`, "success");
      addXP(win/10);
    } else {
       showToast(`PERDU`, "info");
    }
    checkAutoRepay(); saveState(); updateUI();
    
    // Enable controls again or offer replay
    document.querySelectorAll('.btn-premium').forEach(b => b.disabled = false);
  }, 4000);
  
  // Disable buttons
  document.querySelectorAll('.btn-premium').forEach(b => b.disabled = true);
}

// --- HELPER FUNCTIONS & CONSTANTS ---
const R_NUMS = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const R_COLORS = {};
R_COLORS[0] = 'green';
[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].forEach(n => R_COLORS[n] = 'red');
[2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35].forEach(n => R_COLORS[n] = 'black');

function createDeck() {
  const suits = ['H', 'D', 'C', 'S']; 
  const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  let deck = [];
  for (let s of suits) for (let v of values) deck.push({ s, v });
  return deck.sort(() => Math.random() - 0.5);
}

function getHandVal(hand) {
  let val = 0, aces = 0;
  for (let c of hand) {
    if (c.v === 'A') { aces++; val += 11; }
    else if (['J', 'Q', 'K'].includes(c.v)) val += 10;
    else val += parseInt(c.v);
  }
  while (val > 21 && aces > 0) { val -= 10; aces--; }
  return val;
}

function renderCard(c, hidden = false) {
  if (hidden) return `<div class="card-bj" style="background:#111; border-color:var(--neon-purple); background-image:repeating-linear-gradient(45deg, #222 0, #222 10px, #111 10px, #111 20px);">?</div>`;
  const color = (c.s === 'H' || c.s === 'D') ? '#ff4444' : '#ffffff';
  const suit = c.s === 'H' ? '♥' : (c.s === 'D' ? '♦' : (c.s === 'C' ? '♣' : '♠'));
  return `<div class="card-bj" style="color:${color}; background: #222; border: 2px solid var(--glass-border); position: relative;">
            <div style="font-size:14px; position:absolute; top:4px; left:6px;">${c.v}</div>
            <div style="font-size:32px;">${suit}</div>
            <div style="font-size:14px; position:absolute; bottom:4px; right:6px; transform:rotate(180deg);">${c.v}</div>
          </div>`;
}
