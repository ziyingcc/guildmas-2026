(() => {
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const cheerFill = document.getElementById("cheer-fill");
  const cheerPct = document.getElementById("cheer-pct");
  const statsEl = document.getElementById("stats");
  const grandTree = document.getElementById("grand-tree");
  const treeLights = document.getElementById("tree-lights");
  const droidsLayer = document.getElementById("droids-layer");
  const treatsLayer = document.getElementById("treats-layer");
  const btnGame = document.getElementById("btn-game");
  const btnSnow = document.getElementById("btn-snow");
  const btnSound = document.getElementById("btn-sound");

  let width = 0;
  let height = 0;
  let blizzard = false;
  let soundOn = true;
  let gameActive = false;
  let gameTimer = null;
  let cheer = 0;
  let treatsCaught = 0;
  const litBuildings = new Set();
  const totalBuildings = document.querySelectorAll(".building").length;

  // Web Audio cozy chimes
  let audioCtx = null;
  function playChime(freq = 523.25, duration = 0.22) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function showToast(msg) {
    toast.textContent = msg;
  }

  function updateHUD() {
    const pct = Math.min(100, Math.round(cheer));
    cheerFill.style.width = `${pct}%`;
    cheerPct.textContent = `${pct}%`;
    statsEl.textContent = `Lit: ${litBuildings.size}/${totalBuildings} · Treats Caught: ${treatsCaught}`;
    if (pct >= 100 && !grandTree.classList.contains("lit")) {
      grandTree.classList.add("lit");
      showToast("100% Village Cheer! The Grand Guildmas Tree is lit!");
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => playChime(f, 0.3), i * 110));
    }
  }

  function addCheer(amount) {
    cheer = Math.min(100, cheer + amount);
    updateHUD();
  }

  // Populate tree bulbs
  const bulbColors = ["#ff5a00", "#ffd166", "#e63946", "#2a9d8f", "#fff6ea"];
  for (let i = 0; i < 14; i++) {
    const b = document.createElement("span");
    b.className = "tree-bulb";
    b.style.left = `${15 + ((i * 23) % 70)}%`;
    b.style.top = `${10 + ((i * 19) % 80)}%`;
    b.style.background = bulbColors[i % bulbColors.length];
    b.style.boxShadow = `0 0 8px ${bulbColors[i % bulbColors.length]}`;
    b.style.animationDelay = `${(i * 0.15).toFixed(2)}s`;
    treeLights.appendChild(b);
  }

  // Building interactions (mouse + keyboard accessible)
  const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
  document.querySelectorAll(".building").forEach((el, idx) => {
    const activateBuilding = () => {
      const name = el.dataset.name;
      const note = el.dataset.note;
      const firstTime = !el.classList.contains("lit");
      el.classList.add("lit");
      litBuildings.add(name);
      playChime(notes[idx % notes.length]);
      showToast(`${name}: ${note}`);
      if (firstTime) {
        addCheer(15);
      } else {
        addCheer(2);
      }
      if (name === "Droid Depot" && droidsLayer.children.length < 4) {
        const droid = document.createElement("div");
        droid.className = "droid";
        droid.style.animationDuration = `${9 + Math.random() * 6}s`;
        droid.style.animationDelay = `${-Math.random() * 5}s`;
        droidsLayer.appendChild(droid);
      }
    };

    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("click", activateBuilding);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activateBuilding();
      }
    });
  });

  // Grand tree & moon & train
  grandTree.addEventListener("click", () => {
    grandTree.classList.toggle("lit");
    playChime(659.25);
    showToast(grandTree.classList.contains("lit") ? "Grand Tree lights on!" : "Grand Tree lights dimmed.");
  });

  document.getElementById("moon").addEventListener("click", () => {
    playChime(987.77, 0.35);
    showToast("Starlight shimmer over Gingerbread Village!");
    addCheer(5);
  });

  document.getElementById("train").addEventListener("click", () => {
    playChime(440, 0.15);
    setTimeout(() => playChime(554.37, 0.25), 140);
    showToast("All aboard the Droid Express! Chooo chooo!");
    addCheer(5);
  });

  // Mini-game: Candy Rush
  const treatIcons = ["🍬", "🍪", "🍭", "🎁", "⭐"];
  function spawnTreat() {
    if (!gameActive) return;
    const item = document.createElement("span");
    item.className = "treat";
    item.textContent = treatIcons[Math.floor(Math.random() * treatIcons.length)];
    item.style.left = `${8 + Math.random() * 82}%`;
    const duration = 3500 + Math.random() * 2000;
    const start = performance.now();

    item.addEventListener("click", () => {
      treatsCaught += 1;
      addCheer(8);
      playChime(783.99, 0.14);
      item.remove();
    });

    treatsLayer.appendChild(item);

    function fall(now) {
      if (!item.isConnected) return;
      const t = (now - start) / duration;
      if (t >= 1) {
        item.remove();
        return;
      }
      item.style.top = `${-40 + t * (window.innerHeight - 60)}px`;
      requestAnimationFrame(fall);
    }
    requestAnimationFrame(fall);
  }

  btnGame.addEventListener("click", () => {
    gameActive = !gameActive;
    btnGame.textContent = gameActive ? "Stop Candy Rush" : "Start Candy Rush";
    if (gameActive) {
      showToast("Candy Rush active! Click falling treats to boost Village Cheer!");
      spawnTreat();
      gameTimer = setInterval(spawnTreat, 850);
    } else {
      clearInterval(gameTimer);
      treatsLayer.innerHTML = "";
      showToast("Candy Rush paused.");
    }
  });

  btnSnow.addEventListener("click", () => {
    blizzard = !blizzard;
    btnSnow.textContent = blizzard ? "Blizzard: On" : "Blizzard: Off";
    showToast(blizzard ? "Holiday blizzard incoming!" : "Gentle snowfall restored.");
  });

  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });

  // Snowfall canvas
  let flakes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const targetCount = Math.min(180, Math.floor(width / 8));
    flakes = Array.from({ length: targetCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.5,
      s: 0.6 + Math.random() * 1.4,
      d: Math.random() * Math.PI * 2,
    }));
  }

  function tickSnow() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255, 246, 234, 0.78)";
    const speedMult = blizzard ? 2.8 : 1;
    const wind = blizzard ? 1.8 : 0.25;
    for (const f of flakes) {
      f.y += f.s * speedMult;
      f.d += 0.015;
      f.x += Math.sin(f.d) * 0.5 + wind;
      if (f.y > height) {
        f.y = -5;
        f.x = Math.random() * width;
      }
      if (f.x > width) f.x = 0;
      if (f.x < 0) f.x = width;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tickSnow);
  }

  window.addEventListener("resize", resize);
  resize();
  tickSnow();
  updateHUD();
})();
