/* ==========================================================================
   JAVASCRIPT PRESENTATION ENGINE & INTERACTIVE WIDGETS
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. Presentation State Management
// --------------------------------------------------------------------------
let activeIndex = -1; // -1 is Overview, 0 to 5 are slides
const totalSlides = 6;
const orbitRadius = 680; // Must match --orbit-radius in CSS

// Elements
const canvas = document.getElementById('canvas');
const currentSlideLbl = document.getElementById('current-slide-lbl');
const pips = document.querySelectorAll('.pip');
const notesPanel = document.getElementById('speaker-notes-panel');
const notesContentBox = document.getElementById('notes-content-box');
const toggleNotesBtn = document.querySelector('.toggle-notes-btn');

// Slide Labels
const slideNames = [
  "01 // Repetition (DRY)",
  "02 // Anatomy of a Function",
  "03 // Dynamic Functions",
  "04 // Arrow Functions",
  "05 // RPG Live Combat",
  "06 // Best Practices"
];

// --------------------------------------------------------------------------
// 2. Prezi-like Zooming Logic
// --------------------------------------------------------------------------
function zoomToCenter() {
  activeIndex = -1;
  
  // Calculate responsive scale for overview
  // We prioritize the readability of the central node rather than forcing all 
  // outermost edges to fit perfectly, which makes everything too small.
  let scale = 0.85;
  if (window.innerWidth < 1400) scale = 0.75;
  if (window.innerWidth < 900) scale = 0.55;
  if (window.innerWidth < 600) scale = 0.4;

  // Overview is always centered at (0, 0) translation relative to default position
  canvas.style.transform = `scale(${scale}) translate(0px, 0px)`;
  
  updatePresentationUI();
}

function zoomToNode(index) {
  if (index < 0 || index >= totalSlides) return;
  activeIndex = index;

  // Calculate coordinates matching CSS trigonometry (angle in radians)
  const angleDeg = index * 60;
  const angleRad = angleDeg * Math.PI / 180;
  
  // Coordinates are relative to canvas center
  const targetX = orbitRadius * Math.cos(angleRad);
  const targetY = orbitRadius * Math.sin(angleRad);

  // Calculate dynamic scale based on viewport to ensure the card fits perfectly on ANY screen
  const CARD_WIDTH = 800; // Base width of the card
  const CARD_HEIGHT = 600; // Estimated max height of cards

  // We want the card to fit inside the screen, leaving room for the HUD at the bottom
  const availableWidth = window.innerWidth * 0.85;
  const availableHeight = window.innerHeight - 140; // 140px buffer for the HUD

  // Determine the smallest scale needed to fit both constraints
  let scale = Math.min(availableWidth / CARD_WIDTH, availableHeight / CARD_HEIGHT);
  
  // Clamp scale to sensible minimum and maximum bounds
  if (scale > 1.3) scale = 1.3;
  if (scale < 0.45) scale = 0.45;

  // Offset upwards so the bottom HUD doesn't overlap
  const yOffset = 80 / scale;

  // Prezi transform math: translate in raw canvas coordinates (negative of node offset)
  // then scale. This moves the node to center (0,0) and zooms in.
  canvas.style.transform = `scale(${scale}) translate(${-targetX}px, ${-targetY - yOffset}px)`;

  updatePresentationUI();
}

function navigatePresentation(dir) {
  let nextIdx = activeIndex + dir;
  if (nextIdx < -1) {
    nextIdx = totalSlides - 1;
  } else if (nextIdx >= totalSlides) {
    nextIdx = -1;
  }

  if (nextIdx === -1) {
    zoomToCenter();
  } else {
    zoomToNode(nextIdx);
  }
}

function updatePresentationUI() {
  // Update Cards active states
  const cards = document.querySelectorAll('.orbiting-node');
  cards.forEach((card, idx) => {
    if (idx === activeIndex) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });

  const centerNode = document.getElementById('center-node');
  if (activeIndex === -1) {
    centerNode.classList.add('active');
  } else {
    centerNode.classList.remove('active');
  }

  // Update HUD Label
  if (activeIndex === -1) {
    currentSlideLbl.textContent = "OVERVIEW";
  } else {
    currentSlideLbl.textContent = slideNames[activeIndex];
  }

  // Update Pips active state
  pips.forEach((pip, idx) => {
    if (idx === activeIndex + 1) {
      pip.classList.add('active');
    } else {
      pip.classList.remove('active');
    }
  });

  // Update Speaker Notes Panel
  loadSpeakerNotes(activeIndex);
}

// --------------------------------------------------------------------------
// 3. Speaker Notes Panel Logic
// --------------------------------------------------------------------------
function toggleSpeakerNotes() {
  notesPanel.classList.toggle('closed');
  toggleNotesBtn.classList.toggle('active');
}

function loadSpeakerNotes(index) {
  const template = document.querySelector(`#notes-templates .notes-slide[data-index="${index}"]`);
  if (template) {
    notesContentBox.innerHTML = template.innerHTML;
  } else {
    notesContentBox.innerHTML = "<p>No specific notes found for this zoom node.</p>";
  }
}

// --------------------------------------------------------------------------
// 4. Keyboard Controls
// --------------------------------------------------------------------------
document.addEventListener('keydown', (e) => {
  // Ignore keys if typing in interactive inputs or widgets
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
    return;
  }

  if (e.key === 'ArrowRight' || e.key === ' ') {
    e.preventDefault();
    navigatePresentation(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    navigatePresentation(-1);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    zoomToCenter();
  } else if (e.key >= '0' && e.key <= '6') {
    // Number keys 0-6 to jump directly
    const num = parseInt(e.key);
    if (num === 0) {
      zoomToCenter();
    } else {
      zoomToNode(num - 1);
    }
  }
});

// --------------------------------------------------------------------------
// 5. SVG Lines Setup
// --------------------------------------------------------------------------
function initNetworkLines() {
  const centralRadius = 190; // Half of 380px width of central node
  for (let i = 0; i < totalSlides; i++) {
    const angleDeg = i * 60;
    const angleRad = angleDeg * Math.PI / 180;
    
    const startX = centralRadius * Math.cos(angleRad);
    const startY = centralRadius * Math.sin(angleRad);
    
    const endX = orbitRadius * Math.cos(angleRad);
    const endY = orbitRadius * Math.sin(angleRad);
    
    const line = document.getElementById(`line-${i}`);
    if (line) {
      line.setAttribute('x1', startX.toString());
      line.setAttribute('y1', startY.toString());
      line.setAttribute('x2', endX.toString());
      line.setAttribute('y2', endY.toString());
    }
  }
}

// --------------------------------------------------------------------------
// 6. Background Particle Generator
// --------------------------------------------------------------------------
function spawnBackgroundParticles() {
  const container = document.getElementById('particles');
  if (!container) return;

  const particleCount = 20;
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.classList.add('particle');
    
    // Random sizes, speeds, positions
    const size = Math.random() * 4 + 2; // 2px to 6px
    const left = Math.random() * 100; // 0% to 100%
    const delay = Math.random() * 15; // 0s to 15s delay
    const duration = Math.random() * 10 + 10; // 10s to 20s travel

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${left}%`;
    particle.style.animationDelay = `${delay}s`;
    particle.style.animationDuration = `${duration}s`;

    container.appendChild(particle);
  }
}

// --------------------------------------------------------------------------
// 7. Interactive Widgets Logic
// --------------------------------------------------------------------------

/* --- ZOOM 1: DRY SIMULATOR --- */
let manualLinesCount = 0;
const manualOutput = document.getElementById('manual-output');
const automatedOutput = document.getElementById('automated-output');

function addManualLine(event) {
  if (event) event.stopPropagation(); // Prevent clicking card from zooming
  
  if (manualLinesCount === 0) {
    manualOutput.innerHTML = '';
  }

  manualLinesCount++;
  
  const line = document.createElement('div');
  line.classList.add('code-log-line');
  
  if (manualLinesCount > 4) {
    line.classList.add('error-redundant');
    line.innerHTML = `&gt; Warning: Repetitive copy-paste detected! (Line ${manualLinesCount})`;
  } else {
    line.innerHTML = `&gt; console.log("Welcome user!");`;
  }
  
  manualOutput.appendChild(line);
  manualOutput.scrollTop = manualOutput.scrollHeight;
}

function triggerDryStamp(event) {
  if (event) event.stopPropagation();
  
  automatedOutput.innerHTML = '';
  
  // Flash effect on panel
  automatedOutput.classList.add('stamp-active');
  setTimeout(() => {
    automatedOutput.classList.remove('stamp-active');
  }, 400);

  // Add the single function call definition
  const stampDeclaration = document.createElement('div');
  stampDeclaration.classList.add('code-log-line');
  stampDeclaration.innerHTML = `<strong style="color:var(--neon-purple)">&gt; greetUsers(5);</strong> <span style="color:var(--text-muted)">// One call</span>`;
  automatedOutput.appendChild(stampDeclaration);

  // Simulate execution logs running from a single loops inside function
  setTimeout(() => {
    for (let i = 1; i <= 5; i++) {
      const line = document.createElement('div');
      line.classList.add('code-log-line');
      line.innerHTML = `&gt; [greetUsers Output]: Welcome user ${i}!`;
      automatedOutput.appendChild(line);
    }
    automatedOutput.scrollTop = automatedOutput.scrollHeight;
  }, 250);
}


/* --- ZOOM 2: ANATOMY HIGHLIGHTS & KEY IGNITION --- */
const anatomyTooltip = document.getElementById('anatomy-tooltip');
const engineStatus = document.getElementById('engine-status');
const needle = document.getElementById('gauge-needle');
const gaugeFill = document.getElementById('gauge-fill');
const engineTerminal = document.getElementById('engine-terminal');
const keySwitch = document.getElementById('key-switch');

// Setup hover events for code editor tokens
document.querySelectorAll('.token').forEach(token => {
  token.addEventListener('mouseenter', () => {
    const type = token.getAttribute('data-tooltip');
    let msg = "";
    
    switch (type) {
      case 'keyword':
        msg = "<strong>Keyword (function)</strong>: Declares a new function block. It tells JavaScript to register the blueprint in memory.";
        break;
      case 'name':
        msg = "<strong>Identifier / Name (startRaceCar)</strong>: The custom name of our block. We use this exact name to trigger (invoke) the execution.";
        break;
      case 'parameters':
        msg = "<strong>Parameters Slot ()</strong>: Inputs go here! Since these parenthesis are empty, this function takes zero inputs to run.";
        break;
      case 'block':
        msg = "<strong>Execution Block { }</strong>: The engine chamber! The statements inside these brackets are executed in order when called.";
        break;
      case 'invocation':
        msg = "<strong>Invocation Call ()</strong>: Turning the ignition key! This executes the blueprint code, bringing the engine to life.";
        break;
      default:
        msg = "Hover over variables or brackets to dissect the structure.";
    }
    anatomyTooltip.innerHTML = msg;
  });

  token.addEventListener('mouseleave', () => {
    anatomyTooltip.innerHTML = "Hover over the colored code blocks to inspect the engine elements.";
  });
});

let engineState = 'off'; // 'off', 'starting', 'running', 'idling'

function turnIgnitionKey(event) {
  if (event) event.stopPropagation();

  if (engineState === 'off') {
    engineState = 'starting';
    keySwitch.classList.add('key-turning');
    engineStatus.textContent = "CRANKING... (Calling)";
    engineStatus.className = "val";
    engineStatus.style.color = "var(--neon-warning)";
    
    engineTerminal.innerHTML = `&gt; Invoking: startRaceCar()`;
    
    // Rev engine to peak on start
    needle.style.transform = "rotate(70deg)";
    gaugeFill.style.strokeDashoffset = "30"; // Full gauge
    
    setTimeout(() => {
      engineState = 'running';
      engineStatus.textContent = "RUNNING (Active!)";
      engineStatus.className = "val status-running";
      engineStatus.style.color = "";
      
      engineTerminal.innerHTML += `<br><span style="color:var(--neon-green)">&gt; 🏎️ VROOOOOM! Exhaust flame fired!</span>`;
      engineTerminal.scrollTop = engineTerminal.scrollHeight;
      
      // Settle down to idle RPM after revving
      setTimeout(() => {
        if (engineState === 'running') {
          engineState = 'idling';
          needle.style.transform = "rotate(-30deg)"; // Idle RPM
          gaugeFill.style.strokeDashoffset = "90";
          engineStatus.textContent = "IDLING (Awaiting calls)";
        }
      }, 1500);
      
    }, 800);
  } else {
    // Toggle engine off
    engineState = 'off';
    keySwitch.classList.remove('key-turning');
    needle.style.transform = "rotate(-90deg)"; // Zero RPM
    gaugeFill.style.strokeDashoffset = "125";
    engineStatus.textContent = "STANDBY (Declared)";
    engineStatus.className = "val status-off";
    engineTerminal.innerHTML = `&gt; Engine stopped. (Blueprint sits inactive in memory)`;
  }
}


/* --- ZOOM 3: ESPRESSO MACHINE SIMULATOR --- */
const coffeeCupsInput = document.getElementById('coffee-cups');
const cupsCountLabel = document.getElementById('cups-count');
const coffeeStream = document.getElementById('coffee-stream');
const coffeeCup = document.getElementById('coffee-cup');
const espressoTerminal = document.getElementById('espresso-terminal');

coffeeCupsInput.addEventListener('input', (e) => {
  const val = e.target.value;
  cupsCountLabel.textContent = `${val} Cup${val > 1 ? 's' : ''}`;
});

let isBrewing = false;

function brewCoffeeMachine(event) {
  if (event) event.stopPropagation();

  if (isBrewing) return;
  isBrewing = true;

  const beans = document.getElementById('coffee-beans').value;
  const cups = parseInt(coffeeCupsInput.value);
  const executionType = document.querySelector('input[name="execution-type"]:checked').value;

  // Reset cup and stream
  coffeeCup.className = 'coffee-cup';
  coffeeCup.innerHTML = '';
  coffeeStream.className = 'liquid-stream';
  
  // Terminal log
  espressoTerminal.innerHTML = `&gt; brewCoffee(beans = "${beans.split(' ')[0]}", cups = ${cups}) invoked.`;
  
  setTimeout(() => {
    espressoTerminal.innerHTML += `<br>&gt; 🔊 *Grrr grinding ${beans}* (Side effect)`;
    espressoTerminal.scrollTop = espressoTerminal.scrollHeight;
  }, 500);

  setTimeout(() => {
    espressoTerminal.innerHTML += `<br>&gt; 🌡️ Heating water... Ready.`;
    espressoTerminal.scrollTop = espressoTerminal.scrollHeight;
    
    // Start pouring stream
    coffeeStream.classList.add('pouring');
    
    // Spawn steam bubbles
    const steamInterval = setInterval(() => {
      if (!isBrewing) {
        clearInterval(steamInterval);
        return;
      }
      spawnSteamBubble();
    }, 300);
    
    setTimeout(() => {
      clearInterval(steamInterval);
    }, 2500);

  }, 1200);

  // Pouring logic finished
  setTimeout(() => {
    coffeeStream.classList.remove('pouring');
    
    if (executionType === 'return') {
      // Cup fills with coffee
      coffeeCup.classList.add('filled');
      
      setTimeout(() => {
        // Output result icons inside the cup
        let resultCoffee = "☕".repeat(cups);
        coffeeCup.innerHTML = `<span style="font-size:1.1rem; display:block; text-align:center; margin-top:2px;">${resultCoffee}</span>`;
        
        espressoTerminal.innerHTML += `<br><span style="color:var(--neon-green)">&gt; [Returned value]: "${resultCoffee}" successfully output!</span>`;
        espressoTerminal.scrollTop = espressoTerminal.scrollHeight;
        isBrewing = false;
      }, 1500);
      
    } else {
      // Just logged - empty cup returned!
      espressoTerminal.innerHTML += `<br><span style="color:var(--neon-coral)">&gt; [Returned value]: undefined (No return statement executed!)</span>`;
      espressoTerminal.innerHTML += `<br><span style="color:var(--text-muted)">&gt; Warning: Code printed noise to console, but gave NO values back.</span>`;
      espressoTerminal.scrollTop = espressoTerminal.scrollHeight;
      isBrewing = false;
    }
  }, 3200);
}

function spawnSteamBubble() {
  const machinePlate = document.querySelector('.machine-plate');
  const bubble = document.createElement('div');
  bubble.classList.add('steam-cloud');
  
  // Random shift
  const shiftX = Math.random() * 10 - 5;
  bubble.style.left = `calc(50% + ${shiftX}px)`;
  
  machinePlate.appendChild(bubble);
  
  setTimeout(() => {
    bubble.remove();
  }, 1500);
}


/* --- ZOOM 4: SYNTAX MORPH --- */
const morphingCode = document.getElementById('morphing-code');

const codes = {
  traditional: `
    <span class="morph-span keyword">function</span> 
    <span class="morph-span name">double</span><span class="morph-span">(number)</span> 
    <span class="morph-span">{</span><br>
    &nbsp;&nbsp;<span class="morph-span keyword" style="padding-left:14px">return</span> 
    <span class="morph-span">number * 2;</span><br>
    <span class="morph-span">}</span>
  `,
  arrow: `
    <span class="morph-span keyword morph-removed">function</span>
    <span class="morph-span keyword" style="color:var(--neon-purple)">const</span> 
    <span class="morph-span name">double</span> 
    <span class="morph-span morph-added">=</span> 
    <span class="morph-span">number</span> 
    <span class="morph-span morph-added" style="color:var(--neon-cyan)">=&gt;</span> 
    <span class="morph-span">number * 2;</span>
    <span class="morph-span morph-removed">{</span>
    <span class="morph-span keyword morph-removed" style="padding-left:14px">return</span>
    <span class="morph-span morph-removed">}</span>
  `
};

function toggleSyntax(event, type) {
  if (event) event.stopPropagation();

  const btnTrad = document.getElementById('btn-trad');
  const btnArrow = document.getElementById('btn-arrow');
  
  const ruleKeyword = document.getElementById('rule-keyword');
  const ruleArrow = document.getElementById('rule-arrow');
  const ruleBraces = document.getElementById('rule-braces');
  const ruleParens = document.getElementById('rule-parens');

  if (type === 'traditional') {
    btnTrad.classList.add('active');
    btnArrow.classList.remove('active');
    
    // Inject traditional HTML with nice transitions
    morphingCode.innerHTML = codes.traditional;
    
    ruleKeyword.classList.remove('hidden');
    ruleArrow.classList.remove('hidden');
    ruleBraces.classList.add('hidden');
    ruleParens.classList.add('hidden');
  } else {
    btnTrad.classList.remove('active');
    btnArrow.classList.add('active');
    
    // Inject arrow code triggers
    morphingCode.innerHTML = codes.arrow;
    
    ruleKeyword.classList.add('hidden');
    ruleArrow.classList.add('hidden');
    ruleBraces.classList.remove('hidden');
    ruleParens.classList.remove('hidden');
  }
}


/* --- ZOOM 5: RPG COMBAT --- */
let goblinHP = 100;
const goblinSprite = document.getElementById('goblin-sprite');
const goblinHPBar = document.getElementById('goblin-hp');
const goblinHPText = document.getElementById('goblin-hp-text');
const dmgPopup = document.getElementById('rpg-dmg-popup');
const combatLogs = document.getElementById('rpg-combat-logs');
const weaponDamageInput = document.getElementById('rpg-damage');
const critChanceInput = document.getElementById('rpg-crit');

const weaponDamageLabel = document.getElementById('lbl-rpg-damage');
const critChanceLabel = document.getElementById('lbl-rpg-crit');

weaponDamageInput.addEventListener('input', (e) => {
  weaponDamageLabel.textContent = `${e.target.value} DMG`;
});

critChanceInput.addEventListener('input', (e) => {
  critChanceLabel.textContent = `${e.target.value}%`;
});

function triggerRpgAttack(event) {
  if (event) event.stopPropagation();

  if (goblinHP <= 0) {
    combatLogs.innerHTML = `<span style="color:var(--neon-coral)">&gt; Goblin is already dead! Respawn it to fight again.</span><br>` + combatLogs.innerHTML;
    return;
  }

  const baseDmg = parseInt(weaponDamageInput.value);
  const critChance = parseInt(critChanceInput.value);

  // Invoke Damage Calculation
  const roll = Math.random() * 100;
  const isCrit = roll < critChance;
  const finalDamage = isCrit ? baseDmg * 2 : baseDmg;

  // Deduct health
  goblinHP = Math.max(0, goblinHP - finalDamage);
  
  // Animate sprite
  goblinSprite.classList.add('shake', 'flash-red');
  setTimeout(() => {
    goblinSprite.classList.remove('shake', 'flash-red');
  }, 250);

  // Damage popup
  dmgPopup.textContent = isCrit ? `💥 CRIT! ${finalDamage}` : `⚔️ ${finalDamage}`;
  if (isCrit) {
    dmgPopup.classList.add('crit');
  } else {
    dmgPopup.classList.remove('crit');
  }
  
  dmgPopup.classList.remove('animate-dmg');
  void dmgPopup.offsetWidth; // Trigger reflow to restart CSS animation
  dmgPopup.classList.add('animate-dmg');

  // Update HP bar UI
  goblinHPBar.style.width = `${goblinHP}%`;
  goblinHPText.textContent = `Goblin Level 5: ${goblinHP}/100 HP`;
  
  if (goblinHP < 30) {
    goblinHPBar.classList.add('low');
  } else {
    goblinHPBar.classList.remove('low');
  }

  // Logs
  let logsLine = `&gt; Cast Fireball. Roll: ${Math.round(roll)} vs threshold ${critChance}%. `;
  if (isCrit) {
    logsLine += `<span style="color:var(--neon-warning)">CRITICAL strike!</span> Weapon dealt ${finalDamage} DMG!`;
  } else {
    logsLine += `Dealt ${finalDamage} DMG.`;
  }

  if (goblinHP <= 0) {
    logsLine += `<br><span style="color:var(--neon-green)">&gt; 💀 VICTORY! The Goblin was defeated!</span>`;
  }

  combatLogs.innerHTML = logsLine + `<br>` + combatLogs.innerHTML;
  combatLogs.scrollTop = 0;
}

function resetRpgGoblin(event) {
  if (event) event.stopPropagation();

  goblinHP = 100;
  goblinHPBar.style.width = '100%';
  goblinHPBar.classList.remove('low');
  goblinHPText.textContent = `Goblin Level 5: 100/100 HP`;
  combatLogs.innerHTML = `&gt; Spawned fresh Level 5 Goblin. Ready.<br>` + combatLogs.innerHTML;
}

function toggleRpgCode(event) {
  if (event) event.stopPropagation();
  const drawer = document.getElementById('rpg-code-drawer');
  drawer.classList.toggle('open');
}


/* --- ZOOM 6: BEST PRACTICES GAME --- */
let practiceStep = 0; // 3 steps total (0: naming, 1: srp, 2: readability)
const gameStatusMsg = document.getElementById('best-practice-msg');

const rulesIntro = [
  "Rule 1: Use Descriptive Names (Verb + Action). Click the correct card.",
  "Rule 2: Single Responsibility Principle (SRP). Choose the modular clean code.",
  "Rule 3: Readability over Cleverness. Select the legible, self-documenting code."
];

function selectBestPractice(selectedRowIndex) {
  if (selectedRowIndex !== practiceStep) return;

  const badCard = document.getElementById(`cp-bad-${practiceStep}`);
  const goodCard = document.getElementById(`cp-good-${practiceStep}`);

  // We clicked the good card (Right hand card in our markup)
  // Wait, let's look at clicks. We can pass which card was clicked.
  // Actually, we capture it inside the element's click event. Let's inspect where it clicks.
  // The compare-row wrapper has the onclick, so we should identify which card was targeted!
}

// Rewriting click logic specifically for inner cards to distinguish good vs bad
document.querySelectorAll('.compare-card').forEach(card => {
  card.addEventListener('click', (e) => {
    e.stopPropagation(); // Avoid zooming node
    
    const isGood = card.classList.contains('good');
    const parentRow = card.closest('.compare-row');
    
    if (isGood) {
      card.classList.add('selected-correct');
      gameStatusMsg.innerHTML = `<span style="color:var(--neon-green)">✔️ CORRECT! Excellent choice.</span>`;
      
      // Update dots
      document.getElementById(`game-dot-${practiceStep}`).classList.remove('active');
      document.getElementById(`game-dot-${practiceStep}`).classList.add('success');

      setTimeout(() => {
        // Fade row out
        parentRow.style.opacity = '0';
        parentRow.style.transform = 'scale(0.95)';
        
        setTimeout(() => {
          parentRow.style.display = 'none';
          
          practiceStep++;
          if (practiceStep < 3) {
            // Unhide next row
            const nextRow = document.getElementById(`cp-row-${practiceStep}`);
            nextRow.classList.remove('hidden');
            nextRow.style.opacity = '0';
            nextRow.style.transform = 'scale(0.95)';
            
            // Reflow
            void nextRow.offsetWidth;
            
            nextRow.style.opacity = '1';
            nextRow.style.transform = 'scale(1)';
            
            // Update HUD msg
            gameStatusMsg.textContent = rulesIntro[practiceStep];
            document.getElementById(`game-dot-${practiceStep}`).classList.add('active');
          } else {
            // Finished game!
            gameStatusMsg.innerHTML = `<span style="color:var(--neon-green)">🏁 SUCCESS! You've mastered Clean Code principles!</span>`;
          }
        }, 400);

      }, 1000);

    } else {
      card.classList.add('selected-wrong');
      gameStatusMsg.innerHTML = `<span style="color:var(--neon-coral)">❌ TRY AGAIN: That variable/structure makes debugging harder.</span>`;
      
      setTimeout(() => {
        card.classList.remove('selected-wrong');
      }, 1200);
    }
  });
});

let toolboxOrganized = false;
const toolboxView = document.getElementById('toolbox-view');
const toolboxDesc = document.getElementById('toolbox-desc');

function toggleToolbox(event) {
  if (event) event.stopPropagation();

  toolboxOrganized = !toolboxOrganized;

  if (toolboxOrganized) {
    toolboxView.className = 'toolbox-container drawer-organized';
    toolboxDesc.innerHTML = `✨ CURRENT: Organized Technical Toolbox (Descriptive functions, modular layers, clean code that reads like a story). Ready for production!`;
  } else {
    toolboxView.className = 'toolbox-container drawer-messy';
    toolboxDesc.innerHTML = `🚫 CURRENT: Messy Cable Drawer (Untranslated spaghetti variables, zero comments, blocks doing 10 things at once). Click Toggle State.`;
  }
}

// --------------------------------------------------------------------------
// 8. Initialization
// --------------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  initNetworkLines();
  spawnBackgroundParticles();
  
  // Set default code morphing content
  toggleSyntax(null, 'traditional');

  // Trigger initial zoom update (Overview canvas)
  zoomToCenter();
});

// Update zoom elements dynamically if screen size changes
window.addEventListener('resize', () => {
  if (activeIndex === -1) {
    zoomToCenter();
  } else {
    zoomToNode(activeIndex);
  }
});
