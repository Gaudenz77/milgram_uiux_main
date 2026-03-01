document.addEventListener("DOMContentLoaded", () => {

  /* -------------------------------------------------------
     ELEMENT REFERENCES
  ------------------------------------------------------- */

  const toggles = Array.from(document.querySelectorAll(".toggle-input"));
  const currentVoltageEl = document.getElementById("current-voltage");
  const currentLevelEl = document.getElementById("current-level");

  const testButton = document.getElementById("test-button");
  const applyButton = document.getElementById("apply-button");
  const resetButton = document.getElementById("reset-button");

  const buzzSound = document.getElementById("buzz-sound");
  const panel = document.querySelector(".panel-wrapper");

  const osc = document.getElementById("oscilloscope");
  const ctx = osc.getContext("2d");

  let selectedToggle = null;
  let oscActive = false;
  let oscStart = 0;


  /* -------------------------------------------------------
     AMPLITUDE MAPPING
  ------------------------------------------------------- */

  function getAmplitude(volts) {
    volts = Number(volts);
    if (volts < 75) return 10;
    if (volts < 195) return 20;
    if (volts < 315) return 30;
    if (volts < 375) return 40;
    return 55;
  }


  /* -------------------------------------------------------
     LAMP CONTROL
  ------------------------------------------------------- */

  function clearLamps() {
    document.querySelectorAll(".lamp").forEach(l => l.classList.remove("active"));
  }

  function updateLamp(toggleInput) {
    clearLamps();
    if (!toggleInput) return;

    const block = toggleInput.closest(".voltage-block");
    const lamp = block.querySelector(".lamp");
    lamp.classList.add("active");
  }


  /* -------------------------------------------------------
     DISPLAY UPDATE
  ------------------------------------------------------- */

  function updateDisplay(toggleInput) {
    if (!toggleInput) {
      currentVoltageEl.textContent = "--- V";
      currentLevelEl.textContent = "NONE";
      return;
    }

    const volts = toggleInput.dataset.volts;
    const block = toggleInput.closest(".voltage-block");
    const level = block.dataset.level.replace("-", " ").toUpperCase();

    currentVoltageEl.textContent = `${volts} V`;
    currentLevelEl.textContent = level;
  }


  /* -------------------------------------------------------
     OSCILLOSCOPE
  ------------------------------------------------------- */

  function drawOscilloscope(timestamp) {
    if (!oscActive) return;

    const t = (timestamp - oscStart) / 1000;
    const volts = selectedToggle ? Number(selectedToggle.dataset.volts) : 0;
    const amplitude = getAmplitude(volts);

    ctx.fillStyle = "#001100";
    ctx.fillRect(0, 0, osc.width, osc.height);

    ctx.strokeStyle = "#0f3";
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let x = 0; x < osc.width; x++) {
      const y = 40 + Math.sin((x / 20) + t * 12) * amplitude;
      ctx.lineTo(x, y);
    }

    ctx.stroke();
    requestAnimationFrame(drawOscilloscope);
  }

  function triggerOscilloscope(volts) {
    oscActive = true;
    oscStart = performance.now();
    requestAnimationFrame(drawOscilloscope);

    setTimeout(() => {
      oscActive = false;
      ctx.fillStyle = "#001100";
      ctx.fillRect(0, 0, osc.width, osc.height);
    }, 600);
  }


  /* -------------------------------------------------------
     TOGGLE SWITCH LOGIC
  ------------------------------------------------------- */

  toggles.forEach(tg => {
    tg.addEventListener("change", () => {

      // Only one toggle active at a time
      toggles.forEach(other => {
        if (other !== tg) other.checked = false;
      });

      if (!tg.checked) {
        selectedToggle = null;
        updateDisplay(null);
        clearLamps();
        return;
      }

      selectedToggle = tg;
      updateDisplay(tg);
      updateLamp(tg);
    });
  });


  /* -------------------------------------------------------
     APPLY SHOCK
  ------------------------------------------------------- */

  applyButton.addEventListener("click", () => {
    if (!selectedToggle) {
      applyButton.textContent = "SELECT VOLTAGE";
      setTimeout(() => applyButton.textContent = "APPLY SHOCK", 800);
      return;
    }

    const volts = Number(selectedToggle.dataset.volts);

    // Sound intensity
    buzzSound.volume = Math.min(1, volts / 450);
    buzzSound.currentTime = 0;
    buzzSound.play();

    // Buzz animation intensity
    const duration = 0.15 + volts / 900; // 0.15s → 0.65s
    panel.style.setProperty("--buzz-duration", `${duration}s`);
    panel.classList.add("buzzing");
    setTimeout(() => panel.classList.remove("buzzing"), duration * 1000);

    // Oscilloscope
    triggerOscilloscope(volts);

    // Button feedback
    applyButton.textContent = "SHOCK APPLIED";
    setTimeout(() => applyButton.textContent = "APPLY SHOCK", 900);
  });


  /* -------------------------------------------------------
     RESET
  ------------------------------------------------------- */

  resetButton.addEventListener("click", () => {
    toggles.forEach(t => (t.checked = false));
    selectedToggle = null;
    updateDisplay(null);
    clearLamps();

    ctx.fillStyle = "#001100";
    ctx.fillRect(0, 0, osc.width, osc.height);
  });


  /* -------------------------------------------------------
     TEST BUTTON
  ------------------------------------------------------- */

  testButton.addEventListener("click", () => {
    const volts = selectedToggle ? Number(selectedToggle.dataset.volts) : 30;

    triggerOscilloscope(volts);

    testButton.textContent = "TESTING...";
    setTimeout(() => {
      testButton.textContent = "TEST";
    }, 600);
  });

});
