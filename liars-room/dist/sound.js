// Everything is synthesized locally. No audio context exists until the player opts in.
const Sound = (() => {
  "use strict";
  let active = null;
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const link = (node, destination) => { node.connect(destination); return node; };

  function create(ctx) {
    const gain = (dest, level) => {
      const g = link(ctx.createGain(), dest);
      g.gain.value = level;
      return g;
    };
    const master = gain(ctx.destination, 0);
    const room = gain(master, 1);
    const toneBus = gain(room, 1);
    const air = gain(master, 0);
    const start = ctx.currentTime;
    let timer = null, step = 0, next = start + 0.15, lastCue = -1;

    // Three early room reflections, kept out of the background rain.
    for (const [seconds, level] of [[0.037, 0.12], [0.089, 0.075], [0.168, 0.04]]) {
      const delay = link(ctx.createDelay(0.2), gain(master, level));
      delay.delayTime.value = seconds;
      room.connect(delay);
    }

    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 3.73), ctx.sampleRate);
    const wave = noise.getChannelData(0);
    for (let i = 0; i < wave.length; ++i) wave[i] = Math.random() * 2 - 1;
    function filteredNoise(dest, type, frequency, volume, t, duration, speed = 1) {
      const g = gain(dest, duration ? 0 : volume);
      const filter = link(ctx.createBiquadFilter(), g);
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = 0.73;
      const source = link(ctx.createBufferSource(), filter);
      source.buffer = noise;
      source.playbackRate.value = speed;
      source.loop = !duration;
      source.start(t, Math.random() * 2);
      if (duration) {
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(volume, t + duration * 0.15);
        g.gain.exponentialRampToValueAtTime(0.00001, t + duration);
        source.stop(t + duration + 0.01);
      }
    }
    filteredNoise(air, "lowpass", 670, 0.072, start, 0, 0.88);
    filteredNoise(air, "bandpass", 2800, 0.022, start, 0, 1.13);
    for (const [pitch, level, detune] of [[38, 0.016, 0], [38, 0.006, 4], [45, 0.009, -3]]) {
      const osc = link(ctx.createOscillator(), gain(air, level));
      osc.frequency.value = hz(pitch);
      osc.detune.value = detune;
      osc.start(start);
    }
    air.gain.setTargetAtTime(1, start, 0.95);

    function note(midi, t, length, strength, bus = toneBus) {
      // Slightly inharmonic strings. The high partials die before the fundamental.
      for (const [multiple, level, sustain] of [[1, 1, 1], [2.002, 0.23, 0.52], [3.009, 0.09, 0.24]]) {
        const g = gain(bus, 0);
        const osc = link(ctx.createOscillator(), g);
        osc.frequency.value = hz(midi) * multiple;
        const end = t + length * sustain;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(strength * level, t + 0.009);
        g.gain.exponentialRampToValueAtTime(0.00001, end);
        osc.start(t);
        osc.stop(end + 0.015);
      }
    }

    // A sparse, unresolved phrase in D minor, scheduled on the audio clock.
    const theme = [62, 57, 0, 65, 64, 0, 50, 0, 60, 57, 0, 58, 52, 0, 45, 0];
    function schedule() {
      const now = ctx.currentTime;
      if (next < now) next = now + 0.06;
      while (next < now + 0.45) {
        const pitch = theme[step % theme.length];
        if (pitch) note(pitch, next, 4.9, step % 2 ? 0.027 : 0.037);
        step++;
        next += 1.94;
      }
    }
    function pause() {
      clearInterval(timer);
      timer = null;
      if (ctx.state !== "closed") ctx.suspend().catch(() => {});
    }
    function resume() {
      if (timer !== null || document.hidden) return;
      ctx.resume().catch(() => { if (active === engine) stop(); });
      master.gain.setTargetAtTime(0.36, ctx.currentTime, 0.015);
      schedule();
      timer = setInterval(schedule, 260);
    }
    function dispose() {
      clearInterval(timer);
      timer = null;
      if (ctx.state === "closed") return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.006);
      setTimeout(() => { ctx.close().catch(() => {}); }, 45);
    }

    function play(type) {
      const t = ctx.currentTime + 0.008;
      if (timer === null || document.hidden || ctx.state === "closed" || t - lastCue < 0.07) return;
      const rustle = (f, volume, offset, duration) =>
        filteredNoise(room, "bandpass", f, volume, t + offset, duration);
      switch (type) {
        case "pick":
          rustle(1360, 0.22, 0, 0.076);
          note(47, t, 0.22, 0.09, room);
          break;
        case "paper":
          rustle(2400, 0.145, 0, 0.28);
          rustle(1070, 0.15, 0.075, 0.33);
          break;
        case "send":
          rustle(3120, 0.14, 0, 0.052);
          note(69, t, 0.17, 0.052, room);
          break;
        case "answer":
          note(57, t, 0.39, 0.058, room);
          rustle(1180, 0.15, 0.025, 0.11);
          break;
        case "clue":
          note(74, t, 1.5, 0.075, room);
          note(81, t + 0.14, 1.9, 0.046, room);
          break;
        case "success":
        case "failure": {
          const ending = type === "success" ? [50, 57, 62, 65, 69] : [58, 57, 51, 50, 38];
          ending.forEach((pitch, i) => note(pitch, t + i * 0.185, 3.35, 0.078 - i * 0.005, room));
          toneBus.gain.cancelScheduledValues(t);
          toneBus.gain.setTargetAtTime(0.07, t, 0.035);
          toneBus.gain.setTargetAtTime(1, t + 2.7, 0.55);
          break;
        }
        default: return;
      }
      lastCue = t;
    }
    const engine = { resume, pause, dispose, play };
    return engine;
  }

  function stop() {
    const old = active;
    active = null;
    old?.dispose();
    return false;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) active?.pause();
    else active?.resume();
  });
  return Object.freeze({
    get on() { return !!active; },
    toggle() {
      if (active) return stop();
      let ctx;
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return false;
        ctx = new Context();
        active = create(ctx);
        active.resume();
        return true;
      } catch {
        active = null;
        if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
        return false;
      }
    },
    play(type) { active?.play(type); }
  });
})();
