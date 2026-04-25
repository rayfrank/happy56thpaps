const memories = [
  {
    label: "Opening Memory",
    title: "The Steady Center",
    copy:
      "The best part of every room is the way you make it feel like home. You are the steady center we gather around.",
    note:
      "Tap a photo on the right or drag the image space gently to shift the perspective.",
    accent: "#d6a14b",
    accentRgb: "214, 161, 75",
  },
  {
    label: "Family Light",
    title: "Joy Around You",
    copy:
      "There is a special brightness that seems to arrive when you are in the middle of us. This memory feels playful, easy, and full of warmth.",
    note:
      "The images move in their own depth field on the right while the words stay anchored on the left.",
    accent: "#cb8d88",
    accentRgb: "203, 141, 136",
  },
  {
    label: "Portrait Memory",
    title: "Love You Built",
    copy:
      "A calm portrait of the love and care behind the family story we live inside. It feels grounded, generous, and full of grace.",
    note:
      "When a memory becomes active it glides toward the front of the image space without crossing into the text column.",
    accent: "#7ab286",
    accentRgb: "122, 178, 134",
  },
  {
    label: "Quiet Memory",
    title: "A Soft Moment",
    copy:
      "Even in stillness, your warmth stays recognizable. This one leans into the gentler side of your presence and the peace you bring.",
    note:
      "Pause the motion if you want the right-side space to settle for a moment.",
    accent: "#84c9df",
    accentRgb: "132, 201, 223",
  },
];

const desktopLayout = [
  { x: 0.28, y: 0.24, z: -150, ry: 16, rz: -8, bob: 0.92 },
  { x: 0.72, y: 0.22, z: 40, ry: -16, rz: 7, bob: 1.08 },
  { x: 0.26, y: 0.76, z: 90, ry: 14, rz: -6, bob: 1.14 },
  { x: 0.72, y: 0.74, z: -130, ry: -14, rz: 6, bob: 1.02 },
];

const mobileLayout = [
  { x: 0.28, y: 0.24, z: -120, ry: 12, rz: -5, bob: 0.92 },
  { x: 0.72, y: 0.22, z: 20, ry: -12, rz: 5, bob: 1.04 },
  { x: 0.28, y: 0.76, z: 60, ry: 11, rz: -5, bob: 1.08 },
  { x: 0.72, y: 0.76, z: -100, ry: -11, rz: 4, bob: 1.0 },
];

const rootStyle = document.documentElement.style;
const bgCanvas = document.getElementById("spaceBg");
const visualStage = document.getElementById("visualStage");
const copyColumn = document.getElementById("copyColumn");
const photoButtons = [...document.querySelectorAll(".photo-card")];
const nextMemoryButton = document.getElementById("nextMemory");
const toggleMotionButton = document.getElementById("toggleMotion");
const activeLabel = document.getElementById("activeLabel");
const activeTitle = document.getElementById("activeTitle");
const activeCopy = document.getElementById("activeCopy");
const activeNote = document.getElementById("activeNote");
const memoryCount = document.getElementById("memoryCount");
const revealSections = [...document.querySelectorAll(".reveal")];

const state = {
  activeIndex: 0,
  hoveredIndex: -1,
  autoMotion: true,
  compact: window.innerWidth <= 820,
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  spaceRotX: 0,
  spaceRotY: 0,
  targetSpaceRotX: 0,
  targetSpaceRotY: 0,
  dragActive: false,
  lastX: 0,
  lastY: 0,
  bounds: { width: 1, height: 1 },
};

const cards = photoButtons.map((element, index) => ({
  element,
  index,
  phase: Math.random() * Math.PI * 2,
  layout: null,
  focusMix: index === 0 ? 1 : 0,
}));

function setRevealDelays() {
  revealSections.forEach((section, index) => {
    if (!section.classList.contains("is-visible")) {
      section.style.setProperty("--reveal-delay", `${Math.min(index * 90, 220)}ms`);
    }
  });
}

function updateAccent(memory) {
  rootStyle.setProperty("--accent", memory.accent);
  rootStyle.setProperty("--accent-rgb", memory.accentRgb);
}

function updateActiveMemory(index) {
  const normalized = (index + memories.length) % memories.length;
  state.activeIndex = normalized;

  const memory = memories[normalized];
  activeLabel.textContent = memory.label;
  activeTitle.textContent = memory.title;
  activeCopy.textContent = memory.copy;
  activeNote.textContent = memory.note;
  memoryCount.textContent = `${String(normalized + 1).padStart(2, "0")} / ${String(memories.length).padStart(2, "0")}`;
  updateAccent(memory);

  photoButtons.forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.index) === normalized);
  });
}

function currentLayout() {
  return state.compact ? mobileLayout : desktopLayout;
}

function measureStage() {
  const rect = visualStage.getBoundingClientRect();
  state.bounds.width = rect.width || 1;
  state.bounds.height = rect.height || 1;
}

function applyLayout() {
  state.compact = window.innerWidth <= 820;
  measureStage();
  const layout = currentLayout();
  cards.forEach((card, index) => {
    card.layout = layout[index];
  });
}

function rotatePoint(x, y, z, rx, ry) {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return { x: x1, y: y1, z: z2 };
}

function updatePointerFromEvent(event) {
  const bounds = visualStage.getBoundingClientRect();
  const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  const y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
  state.targetPointerX = Math.max(-1, Math.min(1, x));
  state.targetPointerY = Math.max(-1, Math.min(1, y));
}

function makeGradientTexture(innerColor, outerAlpha) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, `rgba(${innerColor}, ${outerAlpha})`);
  gradient.addColorStop(0.3, `rgba(${innerColor}, ${outerAlpha * 0.45})`);
  gradient.addColorStop(1, `rgba(${innerColor}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function initBackground() {
  if (!window.THREE || !bgCanvas) {
    return null;
  }

  try {
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0c12, 0.04);

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 15);

    const renderer = new THREE.WebGLRenderer({
      canvas: bgCanvas,
      alpha: true,
      antialias: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const starGeometry = new THREE.BufferGeometry();
    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const radius = 7 + Math.random() * 12;
      const angle = Math.random() * Math.PI * 2;
      starPositions[i * 3] = Math.cos(angle) * radius;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      starPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));

    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.055,
        transparent: true,
        opacity: 0.42,
        sizeAttenuation: true,
      }),
    );
    scene.add(stars);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.06, 18, 160),
      new THREE.MeshBasicMaterial({
        color: 0xd6a14b,
        transparent: true,
        opacity: 0.16,
      }),
    );
    halo.rotation.x = Math.PI / 2.12;
    scene.add(halo);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(6.1, 0.02, 12, 160),
      new THREE.MeshBasicMaterial({
        color: 0x7b5bd7,
        transparent: true,
        opacity: 0.12,
      }),
    );
    ring.rotation.x = Math.PI / 2.2;
    scene.add(ring);

    const fogTexture = makeGradientTexture("255,255,255", 0.9);
    const fogSprites = [];
    const fogColors = [0x7b5bd7, 0x84c9df, 0xd6a14b];

    for (let i = 0; i < 16; i += 1) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: fogTexture,
          color: fogColors[i % fogColors.length],
          transparent: true,
          opacity: 0.08 + Math.random() * 0.06,
          depthWrite: false,
        }),
      );
      sprite.position.set(
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 8,
        -3 - Math.random() * 6,
      );
      const scale = 5 + Math.random() * 5;
      sprite.scale.set(scale * 1.8, scale, 1);
      sprite.userData = {
        baseX: sprite.position.x,
        baseY: sprite.position.y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.15 + Math.random() * 0.2,
      };
      fogSprites.push(sprite);
      scene.add(sprite);
    }

    return {
      resize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      },
      render(time, pointerX, pointerY) {
        const t = time * 0.001;
        stars.rotation.y -= 0.0007;
        stars.rotation.x = Math.sin(t * 0.2) * 0.08;
        halo.rotation.z += 0.0014;
        halo.rotation.y = pointerX * 0.18;
        ring.rotation.z -= 0.0008;
        ring.rotation.y = -pointerX * 0.12;

        fogSprites.forEach((sprite) => {
          sprite.position.x = sprite.userData.baseX + Math.cos(t * sprite.userData.speed + sprite.userData.phase) * 0.9;
          sprite.position.y = sprite.userData.baseY + Math.sin(t * sprite.userData.speed + sprite.userData.phase) * 0.45;
        });

        camera.position.x += (pointerX * 0.85 - camera.position.x) * 0.035;
        camera.position.y += (-pointerY * 0.55 - camera.position.y) * 0.035;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      },
    };
  } catch {
    return null;
  }
}

const background = initBackground();

photoButtons.forEach((button) => {
  button.addEventListener("click", () => {
    updateActiveMemory(Number(button.dataset.index));
  });

  button.addEventListener("mouseenter", () => {
    state.hoveredIndex = Number(button.dataset.index);
  });

  button.addEventListener("mouseleave", () => {
    state.hoveredIndex = -1;
  });

  button.addEventListener("focus", () => {
    state.hoveredIndex = Number(button.dataset.index);
  });

  button.addEventListener("blur", () => {
    state.hoveredIndex = -1;
  });
});

nextMemoryButton.addEventListener("click", () => {
  updateActiveMemory(state.activeIndex + 1);
});

toggleMotionButton.addEventListener("click", () => {
  state.autoMotion = !state.autoMotion;
  toggleMotionButton.textContent = state.autoMotion ? "Pause motion" : "Resume motion";
  toggleMotionButton.setAttribute("aria-pressed", String(!state.autoMotion));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    updateActiveMemory(state.activeIndex + 1);
  }

  if (event.key === "ArrowLeft") {
    updateActiveMemory(state.activeIndex - 1);
  }
});

visualStage.addEventListener("pointerdown", (event) => {
  if (event.target.closest(".photo-card")) {
    return;
  }

  state.dragActive = true;
  state.lastX = event.clientX;
  state.lastY = event.clientY;
  updatePointerFromEvent(event);
  visualStage.setPointerCapture(event.pointerId);
});

visualStage.addEventListener("pointermove", (event) => {
  updatePointerFromEvent(event);

  if (!state.dragActive) {
    return;
  }

  const dx = event.clientX - state.lastX;
  const dy = event.clientY - state.lastY;
  state.lastX = event.clientX;
  state.lastY = event.clientY;

  state.targetSpaceRotY += dx * 0.0026;
  state.targetSpaceRotX += dy * 0.002;
  state.targetSpaceRotX = Math.max(-0.34, Math.min(0.34, state.targetSpaceRotX));
  state.targetSpaceRotY = Math.max(-0.6, Math.min(0.6, state.targetSpaceRotY));
});

function endDrag(event) {
  state.dragActive = false;

  if (event?.pointerId !== undefined && visualStage.hasPointerCapture(event.pointerId)) {
    visualStage.releasePointerCapture(event.pointerId);
  }
}

visualStage.addEventListener("pointerup", endDrag);
visualStage.addEventListener("pointercancel", endDrag);
visualStage.addEventListener("pointerleave", () => {
  state.targetPointerX = 0;
  state.targetPointerY = 0;
});

window.addEventListener("resize", () => {
  applyLayout();
  if (background) {
    background.resize();
  }
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18 },
  );

  revealSections.forEach((section) => {
    if (!section.classList.contains("is-visible")) {
      observer.observe(section);
    }
  });
} else {
  revealSections.forEach((section) => section.classList.add("is-visible"));
}

function animate(time) {
  const t = time * 0.001;

  state.pointerX += (state.targetPointerX - state.pointerX) * 0.08;
  state.pointerY += (state.targetPointerY - state.pointerY) * 0.08;
  state.spaceRotX += (state.targetSpaceRotX - state.spaceRotX) * 0.08;
  state.spaceRotY += (state.targetSpaceRotY - state.spaceRotY) * 0.08;

  if (state.autoMotion && !state.dragActive) {
    state.targetSpaceRotY += 0.0007;
    state.targetSpaceRotY = Math.max(-0.6, Math.min(0.6, state.targetSpaceRotY));
  }

  const copyTiltX = -state.pointerY * 3;
  const copyTiltY = state.pointerX * 4;
  copyColumn.style.transform =
    `translate3d(0, ${Math.sin(t * 0.9) * 6}px, 0) rotateX(${copyTiltX}deg) rotateY(${copyTiltY}deg)`;

  cards.forEach((card) => {
    const active = card.index === state.activeIndex;
    const hovered = card.index === state.hoveredIndex;
    card.focusMix += ((active ? 1 : 0) - card.focusMix) * 0.08;

    const baseX = (card.layout.x - 0.5) * state.bounds.width;
    const baseY = (card.layout.y - 0.5) * state.bounds.height;
    let x = baseX + Math.cos(t * 0.62 + card.phase) * 22;
    let y = baseY + Math.sin(t * card.layout.bob + card.phase) * 24;
    let z = card.layout.z + Math.sin(t * 0.48 + card.phase) * 90;

    const focusX = state.bounds.width * 0.56 - state.bounds.width * 0.5;
    const focusY = state.bounds.height * 0.5 - state.bounds.height * 0.5;
    const focusZ = 180;

    x = x + (focusX - x) * card.focusMix;
    y = y + (focusY - y) * card.focusMix;
    z = z + (focusZ - z) * card.focusMix;

    const rotated = rotatePoint(
      x,
      y,
      z,
      state.spaceRotX + state.pointerY * 0.08,
      state.spaceRotY + state.pointerX * 0.12,
    );

    const rotX = rotated.y * 0.012 + state.pointerY * -8;
    const rotY = card.layout.ry + rotated.z * 0.018 + state.pointerX * 10;
    const rotZ = card.layout.rz + Math.sin(t * 0.72 + card.phase) * 2.4;
    const scale = active ? 1.12 : hovered ? 1.05 : 1;
    const blur = Math.max(0, (-rotated.z - 20) / 180);
    const opacity = active ? 1 : hovered ? 0.98 : Math.max(0.72, 0.96 - blur * 0.18);

    card.element.style.transform =
      `translate(-50%, -50%) translate3d(${rotated.x}px, ${rotated.y}px, ${rotated.z}px) ` +
      `rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;

    card.element.style.filter =
      `blur(${blur}px) saturate(${active ? 1.08 : hovered ? 1.02 : 0.96}) brightness(${active ? 1.04 : 1})`;
    card.element.style.opacity = String(opacity);
    card.element.style.zIndex = String(40 + Math.round(rotated.z + 220));
    card.element.style.boxShadow = active
      ? `0 24px 58px rgba(0, 0, 0, 0.34), 0 0 34px rgba(${memories[card.index].accentRgb}, 0.16)`
      : hovered
        ? "0 18px 46px rgba(0, 0, 0, 0.28)"
        : "0 14px 36px rgba(0, 0, 0, 0.2)";
  });

  if (background) {
    background.render(time, state.pointerX, state.pointerY);
  }

  window.requestAnimationFrame(animate);
}

setRevealDelays();
applyLayout();
updateActiveMemory(state.activeIndex);
window.requestAnimationFrame(animate);
