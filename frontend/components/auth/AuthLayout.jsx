'use client';

import { useContext, useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon, Globe, X, Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import * as THREE from "three";
import { ThemeContext } from "@/context/themeContext";
import { LomexAILogo } from "@/Icons/Icons";

function ParticleField({ isDark = false }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const W = el.clientWidth;
    const H = el.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 100);
    camera.position.z = 28;

    const COUNT = 700;
    const positions = new Float32Array(COUNT * 3);
    const velocities = [];

    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
      velocities.push({
        x: (Math.random() - 0.5) * 0.01,
        y: (Math.random() - 0.5) * 0.01,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pointColor  = isDark ? 0x888888 : 0x999999;
    const lineColor   = isDark ? 0xaaaaaa : 0x333333;
    const lineOpacity = isDark ? 0.15 : 0.10;

    const mat = new THREE.PointsMaterial({
      color: pointColor, size: 0.18, transparent: true,
      opacity: isDark ? 0.6 : 0.5,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const lineMat = new THREE.LineBasicMaterial({
      color: lineColor, transparent: true, opacity: lineOpacity,
    });

    let linesMesh = null;
    const CONNECT_DIST = 7;

    function buildLines() {
      const pos = geo.attributes.position.array;
      const linePositions = [];
      for (let i = 0; i < COUNT; i++) {
        for (let j = i + 1; j < COUNT; j++) {
          const dx = pos[i*3]-pos[j*3], dy = pos[i*3+1]-pos[j*3+1], dz = pos[i*3+2]-pos[j*3+2];
          if (Math.sqrt(dx*dx+dy*dy+dz*dz) < CONNECT_DIST) {
            linePositions.push(pos[i*3],pos[i*3+1],pos[i*3+2],pos[j*3],pos[j*3+1],pos[j*3+2]);
          }
        }
      }
      if (linesMesh) { scene.remove(linesMesh); linesMesh.geometry.dispose(); }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePositions), 3));
      linesMesh = new THREE.LineSegments(lg, lineMat);
      scene.add(linesMesh);
    }

    let mx = 0, my = 0;
    const onMouse = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouse);

    let frame = 0, raf;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const pos = geo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        pos[i*3]   += velocities[i].x;
        pos[i*3+1] += velocities[i].y;
        if (pos[i*3] > 30 || pos[i*3] < -30) velocities[i].x *= -1;
        if (pos[i*3+1] > 30 || pos[i*3+1] < -30) velocities[i].y *= -1;
      }
      geo.attributes.position.needsUpdate = true;
      frame++;
      if (frame % 3 === 0) buildLines();
      points.rotation.y = mx * 0.03;
      points.rotation.x = my * 0.03;
      if (linesMesh) { linesMesh.rotation.y = mx * 0.03; linesMesh.rotation.x = my * 0.03; }
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [isDark]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}

/* ── Single shared globe that tilts toward the active language ── */
function LangGlobe({ currentLng }) {
  // EN is on the right → tilt right (+20°), SV is on the left → tilt left (-20°)
  const rotate = currentLng === 'en' ? 20 : -20;
  return (
    <motion.div
      animate={{ rotate }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      style={{ display: 'flex', alignItems: 'center', color: 'var(--lx-text-muted4)' }}
    >
      <Globe size={13} strokeWidth={1.5} />
    </motion.div>
  );
}

const TICKER_KEYS = ["ticker_1","ticker_2","ticker_3","ticker_4","ticker_5","ticker_6"];

const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.09 } } };
const fadeUp  = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22,1,0.36,1] } },
};

const AUTH_LAYOUT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400;1,700&family=Manrope:wght@300;400;500;600&display=swap');

  .lx-root {
    font-family: 'Manrope', sans-serif;
    min-height: 100vh;
    background: var(--lx-bg);
    display: grid;
    grid-template-rows: auto 1fr auto;
    overflow: hidden;
    position: relative;
    --lx-bg: #F5F3EF;
    --lx-border: rgba(0,0,0,0.08);
    --lx-text: #111;
    --lx-text-muted: #999;
    --lx-text-muted2: #aaa;
    --lx-text-muted3: #bbb;
    --lx-text-muted4: #888;
    --lx-text-muted5: #777;
    --lx-text-muted6: #c4bfb7;
    --lx-accent: #111;
    --lx-input-border: #D8D5CF;
    --lx-input-placeholder: #C8C4BC;
    --lx-btn-text: #F5F3EF;
    --lx-eyebrow-line: #ccc;
    --lx-form-tag-line: #d0cec9;
    --lx-pw-btn: #bbb;
    --lx-pw-btn-hover: #555;
    --lx-forgot-hover: #111;
    --lx-register-link: #111;
    --lx-submit-hover: #2a2a2a;
    --lx-option-bg: #F5F3EF;
    --lx-option-text: #111;
    --lx-menu-bg: #F5F3EF;
  }
  .dark .lx-root {
    --lx-bg: #0d0d0d;
    --lx-border: rgba(255,255,255,0.06);
    --lx-text: #f5f5f5;
    --lx-text-muted: #737373;
    --lx-text-muted2: #737373;
    --lx-text-muted3: #525252;
    --lx-text-muted4: #a3a3a3;
    --lx-text-muted5: #a3a3a3;
    --lx-text-muted6: #525252;
    --lx-accent: #e5e5e5;
    --lx-input-border: #404040;
    --lx-input-placeholder: #525252;
    --lx-btn-text: #0d0d0d;
    --lx-eyebrow-line: #404040;
    --lx-form-tag-line: #404040;
    --lx-pw-btn: #737373;
    --lx-pw-btn-hover: #a3a3a3;
    --lx-forgot-hover: #e5e5e5;
    --lx-register-link: #e5e5e5;
    --lx-submit-hover: #e5e5e5;
    --lx-option-bg: #171717;
    --lx-option-text: #f5f5f5;
    --lx-menu-bg: #0d0d0d;
  }

  .lx-topbar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 20px 40px; border-bottom: 1px solid var(--lx-border);
    position: relative; z-index: 20;
  }
  @media (max-width: 600px) { .lx-topbar { padding: 16px 20px; } }

  .lx-logo-group { display: flex; align-items: center; gap: 10px; }
  .lx-wordmark {
    font-family: 'Playfair Display', serif; font-size: 18px;
    font-weight: 700; color: var(--lx-text); letter-spacing: -0.01em;
  }

  .lx-topnav {
    font-size: 12px; color: var(--lx-text-muted);
    letter-spacing: 0.04em; text-transform: uppercase;
    display: flex; align-items: center; gap: 12px;
  }
  @media (max-width: 700px) { .lx-topnav { display: none; } }

  .lx-topnav a {
    color: var(--lx-text); text-decoration: none; font-weight: 600;
    border-bottom: 1px solid var(--lx-text); padding-bottom: 1px; transition: opacity 0.15s;
  }
  .dark .lx-root .lx-topnav a { border-bottom-color: rgba(255,255,255,0.4); }
  .lx-topnav a:hover { opacity: 0.5; }

  .lx-topnav-link-btn {
    background: none; border: none; padding: 0; font: inherit; font-size: 12px;
    color: var(--lx-text); font-weight: 600; border-bottom: 1px solid var(--lx-text);
    padding-bottom: 1px; cursor: pointer; letter-spacing: 0.04em;
    text-transform: uppercase; transition: opacity 0.15s;
  }
  .dark .lx-root .lx-topnav-link-btn { border-bottom-color: rgba(255,255,255,0.4); }
  .lx-topnav-link-btn:hover { opacity: 0.5; }

  .lx-hamburger {
    display: none; background: none; border: none;
    color: var(--lx-text); cursor: pointer; padding: 6px; border-radius: 6px;
    align-items: center; justify-content: center; transition: background 0.15s;
  }
  @media (max-width: 700px) { .lx-hamburger { display: flex; } }
  .lx-hamburger:hover { background: var(--lx-border); }

  .lx-mobile-menu {
    position: fixed; top: 0; right: 0; bottom: 0;
    width: min(320px, 88vw); background: var(--lx-menu-bg);
    border-left: 1px solid var(--lx-border); z-index: 200;
    display: flex; flex-direction: column; padding: 24px 28px;
    box-shadow: -12px 0 48px rgba(0,0,0,0.12);
  }
  .lx-mobile-menu-header {
    display: flex; align-items: center; justify-content: space-between; margin-bottom: 36px;
  }
  .lx-mobile-close {
    background: none; border: none; color: var(--lx-text-muted); cursor: pointer;
    padding: 6px; border-radius: 6px; display: flex; align-items: center;
    transition: color 0.15s, background 0.15s;
  }
  .lx-mobile-close:hover { color: var(--lx-text); background: var(--lx-border); }

  .lx-mobile-section { padding: 20px 0; border-bottom: 1px solid var(--lx-border); }
  .lx-mobile-section:last-child { border-bottom: none; }
  .lx-mobile-label {
    font-size: 9.5px; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--lx-text-muted3); margin-bottom: 14px; font-weight: 500;
  }

  .lx-theme-toggle { display: flex; align-items: center; gap: 4px; }
  .lx-theme-btn {
    background: none; border: none; padding: 6px; cursor: pointer;
    color: var(--lx-text-muted); border-radius: 6px; display: flex;
    align-items: center; justify-content: center; transition: color 0.15s, background 0.15s;
  }
  .lx-theme-btn:hover { color: var(--lx-text); background: var(--lx-border); }
  .lx-theme-btn.lx-theme-active { color: var(--lx-text); }

  /* ── Shared lang switcher (desktop + mobile) ── */
  .lx-lang-switcher {
    display: flex; align-items: center; gap: 6px;
  }
  .lx-lang-switcher-sep {
    display: flex; align-items: center; gap: 6px;
    margin-left: 8px; padding-left: 8px;
    border-left: 1px solid var(--lx-border);
  }
  .lx-lng-btn {
    background: none; border: none; padding: 3px 4px;
    font-family: 'Manrope', sans-serif; font-size: 11px; font-weight: 600;
    letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--lx-text-muted3); cursor: pointer;
    transition: color 0.15s;
  }
  .lx-lng-btn.lx-lng-active { color: var(--lx-text); }
  .lx-lng-btn:hover { color: var(--lx-text-muted4); }

  .lx-mobile-nav-link {
    display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500;
    color: var(--lx-text-muted4); padding: 10px 0; background: none; border: none;
    cursor: pointer; font-family: 'Manrope', sans-serif; letter-spacing: 0.01em;
    text-align: left; width: 100%; transition: color 0.15s;
  }
  .lx-mobile-nav-link:hover { color: var(--lx-text); }

  .lx-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.35);
    z-index: 199; backdrop-filter: blur(2px);
  }

  .lx-body { display: flex; align-items: stretch; position: relative; }

  .lx-left {
    flex: 1; display: flex; flex-direction: column; justify-content: center;
    padding: 56px 64px; position: relative; overflow: hidden;
  }
  @media (max-width: 880px) { .lx-left { display: none; } }
  .lx-left-content { position: relative; z-index: 1; }

  .lx-eyebrow {
    font-size: 10.5px; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--lx-text-muted2); display: flex; align-items: center;
    gap: 12px; margin-bottom: 28px;
  }
  .lx-eyebrow::before { content: ''; display: block; width: 36px; height: 1px; background: var(--lx-eyebrow-line); }

  .lx-headline {
    font-family: 'Playfair Display', serif; font-size: clamp(38px, 4.5vw, 64px);
    font-weight: 700; line-height: 1.1; color: var(--lx-text);
    letter-spacing: -0.025em; margin-bottom: 24px;
  }
  .lx-headline i { font-style: italic; font-weight: 400; color: var(--lx-text-muted5); }

  .lx-body-text {
    font-size: 14px; color: var(--lx-text-muted4); font-weight: 300;
    line-height: 1.85; max-width: 340px; margin-bottom: 52px;
  }
  .lx-stats { display: flex; gap: 44px; }
  .lx-stat-val {
    font-family: 'Playfair Display', serif; font-size: 30px; font-weight: 700;
    color: var(--lx-text); letter-spacing: -0.02em; display: block; line-height: 1; margin-bottom: 5px;
  }
  .lx-stat-key { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--lx-text-muted3); font-weight: 500; }

  .lx-col-div { width: 1px; background: var(--lx-border); margin: 40px 0; flex-shrink: 0; }
  @media (max-width: 880px) { .lx-col-div { display: none; } }

  .lx-right {
    width: 100%; max-width: 460px; display: flex; flex-direction: column;
    justify-content: center; padding: 56px 64px;
  }
  @media (max-width: 880px) { .lx-right { max-width: 100%; padding: 40px 24px; margin: 0 auto; } }
  @media (max-width: 480px) { .lx-right { padding: 32px 20px; } }

  .lx-form-tag {
    font-size: 10.5px; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--lx-text-muted3); display: flex; align-items: center; gap: 10px; margin-bottom: 16px;
  }
  .lx-form-tag::before { content: ''; width: 22px; height: 1px; background: var(--lx-form-tag-line); }

  .lx-form-title {
    font-family: 'Playfair Display', serif; font-size: 30px; font-weight: 700;
    color: var(--lx-text); letter-spacing: -0.02em; line-height: 1.15; margin-bottom: 6px;
  }
  @media (max-width: 480px) { .lx-form-title { font-size: 26px; } }

  .lx-form-sub { font-size: 13px; color: var(--lx-text-muted2); font-weight: 300; margin-bottom: 40px; line-height: 1.7; }

  .lx-field { margin-bottom: 22px; }
  .lx-label {
    display: block; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--lx-text-muted2); margin-bottom: 10px; font-weight: 500;
  }
  .lx-input {
    width: 100%; background: transparent; border: none;
    border-bottom: 1.5px solid var(--lx-input-border); padding: 10px 0;
    font-size: 14.5px; font-family: 'Manrope', sans-serif; font-weight: 400;
    color: var(--lx-text); outline: none; transition: border-color 0.25s;
    border-radius: 0; -webkit-appearance: none;
  }
  .lx-input::placeholder { color: var(--lx-input-placeholder); }
  .lx-input:focus, .lx-input.lx-focused { border-bottom-color: var(--lx-accent); }

  .lx-pw-wrap { position: relative; }
  .lx-pw-wrap .lx-input { padding-right: 28px; }
  .lx-pw-btn {
    position: absolute; right: 0; top: 50%; transform: translateY(-50%);
    background: none; border: none; color: var(--lx-pw-btn);
    cursor: pointer; padding: 4px; display: flex; align-items: center; transition: color 0.15s;
  }
  .lx-pw-btn:hover { color: var(--lx-pw-btn-hover); }

  select.lx-input {
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23aaa' stroke-width='1.4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 2px center; cursor: pointer;
  }
  .dark .lx-root select.lx-input {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23737373' stroke-width='1.4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  }
  select.lx-input option { background: var(--lx-option-bg); color: var(--lx-option-text); }

  .lx-bar {
    height: 1.5px; background: var(--lx-accent); transform: scaleX(0);
    transform-origin: left; transition: transform 0.35s cubic-bezier(0.22,1,0.36,1);
    margin-top: -1.5px; position: relative; z-index: 1;
  }
  .lx-bar.lx-bar-on { transform: scaleX(1); }

  .lx-terms { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 22px; }
  .lx-terms input[type="checkbox"] { margin-top: 4px; accent-color: var(--lx-accent); }
  .lx-terms label { font-size: 12px; color: var(--lx-text-muted2); cursor: pointer; line-height: 1.5; }
  .lx-terms a { color: var(--lx-text); text-decoration: underline; transition: opacity 0.15s; }
  .lx-terms a:hover { opacity: 0.7; }

  .lx-forgot-row { display: flex; justify-content: flex-end; margin-top: -8px; margin-bottom: 38px; }
  .lx-forgot { font-size: 11px; color: var(--lx-text-muted3); text-decoration: none; letter-spacing: 0.02em; transition: color 0.15s; }
  .lx-forgot:hover { color: var(--lx-forgot-hover); }

  .lx-submit {
    width: 100%; padding: 15px 24px; background: var(--lx-accent); color: var(--lx-btn-text);
    border: none; font-family: 'Manrope', sans-serif; font-size: 12px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer;
    transition: background 0.2s, transform 0.15s; display: flex; align-items: center;
    justify-content: center; gap: 10px; margin-bottom: 28px;
  }
  .lx-submit:hover:not(:disabled) { background: var(--lx-submit-hover); transform: translateY(-1px); }
  .lx-submit:active:not(:disabled) { transform: translateY(0); }
  .lx-submit:disabled { opacity: 0.4; cursor: not-allowed; }
  .lx-arrow { display: inline-block; transition: transform 0.2s; }
  .lx-submit:hover:not(:disabled) .lx-arrow { transform: translateX(5px); }

  .lx-register { font-size: 12px; color: var(--lx-text-muted2); text-align: center; }
  .lx-register a {
    color: var(--lx-register-link); text-decoration: none; font-weight: 600;
    border-bottom: 1px solid currentColor; padding-bottom: 1px; transition: opacity 0.15s;
  }
  .dark .lx-root .lx-register a { border-bottom-color: rgba(255,255,255,0.4); }
  .lx-register a:hover { opacity: 0.7; }
  .lx-register-btn {
    background: none; border: none; padding: 0; font: inherit;
    color: var(--lx-register-link); font-weight: 600;
    border-bottom: 1px solid currentColor; padding-bottom: 1px; cursor: pointer; transition: opacity 0.15s;
  }
  .dark .lx-root .lx-register-btn { border-bottom-color: rgba(255,255,255,0.4); }
  .lx-register-btn:hover { opacity: 0.7; }

  .lx-ticker {
    border-top: 1px solid var(--lx-border); padding: 11px 0; overflow: hidden;
    position: relative; z-index: 20; background: var(--lx-bg);
  }
  .lx-ticker-track {
    display: flex; white-space: nowrap;
    animation: lxTicker 32s linear infinite; will-change: transform;
  }
  .lx-ticker-item {
    font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--lx-text-muted6); font-weight: 500; padding: 0 20px; flex-shrink: 0;
  }
  @keyframes lxTicker {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
`;

/* ── Reusable lang switcher — SV · globe · EN ── */
function LangSwitcher({ currentLng, setLanguage, sepClass = "" }) {
  const globeRotate = currentLng === 'en' ? 20 : -20;
  return (
    <div className={sepClass || "lx-lang-switcher"} role="group" aria-label="Language">
      <button
        type="button"
        onClick={() => setLanguage('sv')}
        className={`lx-lng-btn ${currentLng === 'sv' ? 'lx-lng-active' : ''}`}
        aria-pressed={currentLng === 'sv'}
      >
        SV
      </button>

      <motion.div
        animate={{ rotate: globeRotate }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        style={{ display: 'flex', alignItems: 'center', color: 'var(--lx-text-muted4)' }}
      >
        <Globe size={13} strokeWidth={1.5} />
      </motion.div>

      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`lx-lng-btn ${currentLng === 'en' ? 'lx-lng-active' : ''}`}
        aria-pressed={currentLng === 'en'}
      >
        EN
      </button>
    </div>
  );
}

export { stagger, fadeUp };

export default function AuthLayout({
  children,
  formTag = "Secure access",
  formTitle,
  formSubtitle,
  navLabel = "No account?",
  navHref = "/register",
  navLinkText = "Sign up",
  onSwitchAuthMode,
  showAccountNav = true,
}) {
  const themeContext = useContext(ThemeContext);
  const theme    = themeContext?.theme    ?? 'light';
  const setTheme = themeContext?.setTheme ?? (() => {});
  const isDark   = theme === 'dark';

  const { t, i18n: i18nInstance } = useTranslation();
  const currentLng  = (i18nInstance?.language || 'sv').slice(0, 2);
  const setLanguage = (lng) => i18nInstance?.changeLanguage(lng);

  const [menuOpen, setMenuOpen] = useState(false);

  const tickerItems = TICKER_KEYS.map((key) => t(key));
  const tickerDuped = [...tickerItems, ...tickerItems, ...tickerItems, ...tickerItems];

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <>
      <style>{AUTH_LAYOUT_STYLES}</style>
      <div className="lx-root">

        {/* ── Topbar ── */}
        <motion.header
          className="lx-topbar"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="lx-logo-group">
            <LomexAILogo size={26} dark={isDark} />
            <span className="lx-wordmark">LomexAI</span>
          </div>

          {/* Desktop nav */}
          <div className="lx-topnav">
            <div className="lx-theme-toggle">
              <button type="button" onClick={() => setTheme('light')}
                className={`lx-theme-btn ${theme === 'light' ? 'lx-theme-active' : ''}`}
                aria-label="Light mode">
                <Sun className="w-4 h-4" strokeWidth={1.8} />
              </button>
              <button type="button" onClick={() => setTheme('dark')}
                className={`lx-theme-btn ${theme === 'dark' ? 'lx-theme-active' : ''}`}
                aria-label="Dark mode">
                <Moon className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            {/* Desktop: SV · globe · EN with left border separator */}
            <LangSwitcher
              currentLng={currentLng}
              setLanguage={setLanguage}
              sepClass="lx-lang-switcher-sep"
            />

            {showAccountNav && (
              <>
                <span>{navLabel}&nbsp;&nbsp;</span>
                {onSwitchAuthMode ? (
                  <button type="button" onClick={onSwitchAuthMode} className="lx-topnav-link-btn">
                    {navLinkText}
                  </button>
                ) : (
                  <a href={navHref}>{navLinkText}</a>
                )}
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button type="button" className="lx-hamburger"
            onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={20} strokeWidth={1.8} />
          </button>
        </motion.header>

        {/* ── Mobile drawer ── */}
        <AnimatePresence>
          {menuOpen && (
            <>
              <motion.div className="lx-overlay"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }} onClick={() => setMenuOpen(false)} />

              <motion.div className="lx-mobile-menu"
                initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}>

                <div className="lx-mobile-menu-header">
                  <div className="lx-logo-group">
                    <LomexAILogo size={22} dark={isDark} />
                    <span className="lx-wordmark" style={{ fontSize: 16 }}>LomexAI</span>
                  </div>
                  <button type="button" className="lx-mobile-close"
                    onClick={() => setMenuOpen(false)} aria-label="Close menu">
                    <X size={18} strokeWidth={1.8} />
                  </button>
                </div>

                {/* Theme */}
                <div className="lx-mobile-section">
                  <p className="lx-mobile-label">Theme</p>
                  <div className="lx-theme-toggle">
                    <button type="button" onClick={() => setTheme('light')}
                      className={`lx-theme-btn ${theme === 'light' ? 'lx-theme-active' : ''}`}
                      aria-label="Light mode">
                      <Sun size={16} strokeWidth={1.8} />
                    </button>
                    <button type="button" onClick={() => setTheme('dark')}
                      className={`lx-theme-btn ${theme === 'dark' ? 'lx-theme-active' : ''}`}
                      aria-label="Dark mode">
                      <Moon size={16} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>

                {/* Language — mobile: SV · globe · EN */}
                <div className="lx-mobile-section">
                  <p className="lx-mobile-label">Language</p>
                  <LangSwitcher currentLng={currentLng} setLanguage={setLanguage} />
                </div>

                {/* Nav link */}
                {showAccountNav && (
                  <div className="lx-mobile-section">
                    <p className="lx-mobile-label">Account</p>
                    {onSwitchAuthMode ? (
                      <button type="button" className="lx-mobile-nav-link"
                        onClick={() => { onSwitchAuthMode(); setMenuOpen(false); }}>
                        <span>→</span> {navLinkText}
                      </button>
                    ) : (
                      <a href={navHref} className="lx-mobile-nav-link"
                        onClick={() => setMenuOpen(false)}>
                        <span>→</span> {navLinkText}
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* ── Main ── */}
        <main className="lx-body">
          <div className="lx-left">
            <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
              <ParticleField isDark={isDark} />
            </div>
            <motion.div className="lx-left-content" variants={stagger} initial="hidden" animate="visible">
              <motion.p variants={fadeUp} className="lx-eyebrow">{t("auth_eyebrow")}</motion.p>
              <motion.h1 variants={fadeUp} className="lx-headline">
                {t("auth_headline")}<br /><i>{t("auth_headline_italic")}</i>
              </motion.h1>
              <motion.p variants={fadeUp} className="lx-body-text">{t("auth_body")}</motion.p>
              <motion.div variants={fadeUp} className="lx-stats">
                <div>
                  <span className="lx-stat-val">99.9%</span>
                  <span className="lx-stat-key">{t("uptime")}</span>
                </div>
                <div>
                  <span className="lx-stat-val">∞</span>
                  <span className="lx-stat-key">{t("context")}</span>
                </div>
                <div>
                  <span className="lx-stat-val">SOC2</span>
                  <span className="lx-stat-key">{t("certified")}</span>
                </div>
              </motion.div>
            </motion.div>
          </div>

          <div className="lx-col-div" />

          <div className="lx-right">
            <motion.div variants={stagger} initial="hidden" animate="visible">
              <motion.p variants={fadeUp} className="lx-form-tag">{formTag}</motion.p>
              <motion.h2 variants={fadeUp} className="lx-form-title">{formTitle}</motion.h2>
              <motion.p variants={fadeUp} className="lx-form-sub">{formSubtitle}</motion.p>
              {children}
            </motion.div>
          </div>
        </main>

        {/* ── Ticker ── */}
        <div className="lx-ticker">
          <div className="lx-ticker-track">
            {tickerDuped.map((item, i) => (
              <span key={i} className="lx-ticker-item">{item}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}