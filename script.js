(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const COLS = 10;
  const ROWS = 20;
  const DROP_INTERVAL_MS = 420;
  const MOVE_INTERVAL_MS = 220;

  const COLORS = [
    "#4EA8FF",
    "#F2A93B",
    "#7ED07E",
    "#F06E7C",
    "#B98CE0",
    "#4DD4C6",
    "#FFD25F",
  ];

  const SHAPES = [
    [[0, 1], [1, 1], [2, 1], [3, 1]], // I
    [[0, 0], [1, 0], [0, 1], [1, 1]], // O
    [[0, 1], [1, 1], [2, 1], [1, 0]], // T
    [[0, 1], [1, 1], [2, 1], [2, 0]], // L
    [[0, 1], [1, 1], [2, 1], [0, 0]], // J
    [[0, 1], [1, 1], [1, 0], [2, 0]], // S
    [[0, 0], [1, 0], [1, 1], [2, 1]], // Z
  ];

  const dev = (name, variant = "original") =>
    `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${name}/${name}-${variant}.svg`;
  const si = (slug, hex) => `https://cdn.simpleicons.org/${slug}/${hex}`;

  const TECHNOLOGIES = [
    { name: "JavaScript", url: dev("javascript") },
    { name: "TypeScript", url: dev("typescript") },
    { name: "Java", url: dev("java") },
    { name: "Python", url: dev("python") },
    { name: "HTML5", url: dev("html5") },
    { name: "CSS3", url: dev("css3") },
    { name: "Node.js", url: dev("nodejs") },
    { name: "Spring Boot", url: dev("spring") },
    { name: "React", url: dev("react") },
    { name: "JUnit", url: dev("junit") },
    { name: "MySQL", url: dev("mysql") },
    { name: "Docker", url: dev("docker") },
    { name: "Git", url: dev("git") },
    { name: "Maven", url: dev("apachemaven", "original-wordmark") },
    { name: "npm", url: dev("npm", "original-wordmark") },
    { name: "JSON", url: si("json", "2A2A2A") },
    { name: "AWS", url: dev("amazonwebservices", "original-wordmark") },
    { name: "S3", url: si("amazons3", "569A31") },
    { name: "EC2", url: si("amazonec2", "FF9900") },
    { name: "Lambda", url: si("awslambda", "FF9900") },
    { name: "RDS", url: si("amazonrds", "527FFF") },
    { name: "SQS", url: si("amazonsimplequeueservice", "FF4F8B") },
    { name: "SNS", url: si("amazonsimplenotificationservice", "E7157B") },
    { name: "Fargate", url: si("awsfargate", "FF9900") },
    { name: "Step Functions", url: si("awsstepfunctions", "E7157B") },
    { name: "EventBridge", url: si("amazoneventbridge", "E7157B") },
  ];

  const iconPool = [];
  TECHNOLOGIES.forEach((tech) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => iconPool.push({ img, name: tech.name });
    img.src = tech.url;
  });

  let board = createEmptyBoard();
  let piece = null;
  let cellSize = 24;
  let lastDrop = 0;
  let lastMove = 0;
  const usedIcons = new Set();

  function createEmptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function resize() {
    const parent = canvas.parentElement;
    const availW = parent.clientWidth;
    const availH = parent.clientHeight;
    if (availW <= 0 || availH <= 0) return;

    const size = Math.max(
      6,
      Math.floor(Math.min(availW / COLS, availH / ROWS))
    );
    cellSize = size;

    const dpr = window.devicePixelRatio || 1;
    const cssW = cellSize * COLS;
    const cssH = cellSize * ROWS;
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function shapeBounds(shape) {
    let minX = Infinity,
      maxX = -Infinity;
    for (const [x] of shape) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    return { minX, maxX, width: maxX - minX + 1 };
  }

  function canPlace(shape, ox, oy) {
    for (const [cx, cy] of shape) {
      const bx = ox + cx;
      const by = oy + cy;
      if (bx < 0 || bx >= COLS || by >= ROWS) return false;
      if (by >= 0 && board[by][bx] !== null) return false;
    }
    return true;
  }

  function spawnPiece() {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const iconCellIdx = Math.floor(Math.random() * shape.length);

    const { minX, width } = shapeBounds(shape);
    const x = Math.floor((COLS - width) / 2) - minX;
    const y = 0;

    if (!canPlace(shape, x, y)) {
      board = createEmptyBoard();
      usedIcons.clear();
    }

    const available = iconPool.filter((i) => !usedIcons.has(i.name));
    const icon =
      available.length > 0
        ? available[Math.floor(Math.random() * available.length)]
        : null;
    if (icon) usedIcons.add(icon.name);

    piece = { shape, color, icon, iconCellIdx, x, y };
  }

  function lockPiece() {
    for (let i = 0; i < piece.shape.length; i++) {
      const [cx, cy] = piece.shape[i];
      const bx = piece.x + cx;
      const by = piece.y + cy;
      if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
        board[by][bx] = {
          color: piece.color,
          icon: i === piece.iconCellIdx ? piece.icon : null,
        };
      }
    }

    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((cell) => cell !== null)) {
        for (const cell of board[r]) {
          if (cell.icon) usedIcons.delete(cell.icon.name);
        }
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        r++;
      }
    }

    piece = null;
  }

  function update(now) {
    if (!piece) {
      spawnPiece();
      lastDrop = now;
      lastMove = now;
    }

    if (now - lastMove > MOVE_INTERVAL_MS) {
      lastMove = now;
      const dir = Math.floor(Math.random() * 3) - 1;
      if (dir !== 0 && canPlace(piece.shape, piece.x + dir, piece.y)) {
        piece.x += dir;
      }
    }

    if (now - lastDrop > DROP_INTERVAL_MS) {
      lastDrop = now;
      if (canPlace(piece.shape, piece.x, piece.y + 1)) {
        piece.y++;
      } else {
        lockPiece();
      }
    }
  }

  function drawCell(cx, cy, color, icon) {
    const px = cx * cellSize;
    const py = cy * cellSize;
    const s = cellSize;
    const hasIcon =
      icon && icon.img && icon.img.complete && icon.img.naturalWidth > 0;

    ctx.fillStyle = color;
    ctx.fillRect(px, py, s, s);

    if (!hasIcon) {
      const bevel = Math.max(1, Math.floor(s * 0.12));
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(px, py, s, bevel);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(px, py + s - bevel, s, bevel);
    }

    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

    if (hasIcon) {
      const chipInset = Math.max(2, Math.floor(s * 0.1));
      const chipX = px + chipInset;
      const chipY = py + chipInset;
      const chipS = s - 2 * chipInset;

      ctx.fillStyle = "rgba(255,255,255,0.97)";
      ctx.fillRect(chipX, chipY, chipS, chipS);
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(chipX + 0.5, chipY + 0.5, chipS - 1, chipS - 1);

      const iconPad = Math.max(2, Math.floor(s * 0.16));
      try {
        ctx.drawImage(
          icon.img,
          px + iconPad,
          py + iconPad,
          s - 2 * iconPad,
          s - 2 * iconPad
        );
      } catch (_) {
        // ignore SVG draw failures on very old browsers
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, cellSize * COLS, cellSize * ROWS);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = board[r][c];
        if (cell) drawCell(c, r, cell.color, cell.icon);
      }
    }

    if (piece) {
      for (let i = 0; i < piece.shape.length; i++) {
        const [cx, cy] = piece.shape[i];
        const bx = piece.x + cx;
        const by = piece.y + cy;
        if (by < 0) continue;
        drawCell(
          bx,
          by,
          piece.color,
          i === piece.iconCellIdx ? piece.icon : null
        );
      }
    }
  }

  function loop(now) {
    update(now);
    draw();
    requestAnimationFrame(loop);
  }

  let resizeQueued = false;
  function queueResize() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      resize();
    });
  }

  window.addEventListener("resize", queueResize);
  window.addEventListener("orientationchange", queueResize);
  if (window.ResizeObserver) {
    new ResizeObserver(queueResize).observe(canvas.parentElement);
  }

  resize();
  requestAnimationFrame(loop);
})();
