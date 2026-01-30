// ── Ludo Game ──
(() => {
    const canvas = document.getElementById('board');
    const ctx = canvas.getContext('2d');
    const SIZE = 600;
    const CELL = SIZE / 15;

    const COLORS = {
        red:    { main: '#e74c3c', light: '#fadbd8', dark: '#c0392b' },
        green:  { main: '#2ecc71', light: '#d5f5e3', dark: '#27ae60' },
        yellow: { main: '#f1c40f', light: '#fef9e7', dark: '#d4ac0d' },
        blue:   { main: '#3498db', light: '#d6eaf8', dark: '#2471a3' },
    };

    const DICE_FACES = ['\u2680','\u2681','\u2682','\u2683','\u2684','\u2685'];

    // ── 52-cell outer loop [col, row] ──
    // Clockwise from Red's entry. Each arm has col 6 and col 8 (or row 6 and row 8).
    // Row/col 7 is the home stretch (center line), not part of the outer loop.
    // Corners are single cells at [0,7], [7,0], [14,7], [7,14].
    const path52 = [];
    for (let r = 14; r >= 9; r--) path52.push([6, r]);   // Bottom arm, col 6 UP
    for (let c = 5; c >= 0; c--) path52.push([c, 8]);    // Left arm, row 8 LEFT
    path52.push([0, 7]);                                   // Left corner
    for (let c = 0; c <= 5; c++) path52.push([c, 6]);     // Left arm, row 6 RIGHT
    for (let r = 5; r >= 0; r--) path52.push([6, r]);     // Top arm, col 6 UP
    path52.push([7, 0]);                                   // Top corner
    for (let r = 0; r <= 5; r++) path52.push([8, r]);     // Top arm, col 8 DOWN
    for (let c = 9; c <= 14; c++) path52.push([c, 6]);    // Right arm, row 6 RIGHT
    path52.push([14, 7]);                                  // Right corner
    for (let c = 14; c >= 9; c--) path52.push([c, 8]);    // Right arm, row 8 LEFT
    for (let r = 9; r <= 14; r++) path52.push([8, r]);    // Bottom arm, col 8 DOWN
    path52.push([7, 14]);                                  // Bottom corner
    // Total: 6+6+1+6+6+1+6+6+1+6+6+1 = 52

    const startIdx = { red: 0, green: 13, yellow: 26, blue: 39 };
    const homeEntryIdx = { red: 51, green: 12, yellow: 25, blue: 38 };

    const homeStretch = {
        red:    [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
        green:  [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
        yellow: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
        blue:   [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
    };

    const basePositions = {
        red:    [[2,11],[3,11],[2,12],[3,12]],
        green:  [[2,2],[3,2],[2,3],[3,3]],
        yellow: [[11,2],[12,2],[11,3],[12,3]],
        blue:   [[11,11],[12,11],[11,12],[12,12]],
    };

    const safeIndices = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

    // ── Game State ──
    let players, currentPlayerIdx, diceValue, rolled, gameOver, waitingForSelection;

    function initGame() {
        players = {};
        for (const color of ['red','green','yellow','blue']) {
            players[color] = {
                pieces: [0,1,2,3].map(i => ({ state: 'base', baseIdx: i, loopPos: -1, homePos: -1 })),
                finished: 0,
            };
        }
        currentPlayerIdx = 0;
        diceValue = 1;
        rolled = false;
        gameOver = false;
        waitingForSelection = false;
        setMessage('Red goes first. Roll the dice!');
        updateUI();
        draw();
    }

    function currentColor() { return ['red','green','yellow','blue'][currentPlayerIdx]; }

    function rollDice() {
        if (rolled || gameOver) return;
        diceValue = Math.floor(Math.random() * 6) + 1;
        rolled = true;

        const diceEl = document.getElementById('dice');
        diceEl.textContent = DICE_FACES[diceValue - 1];
        diceEl.classList.add('rolling');
        setTimeout(() => diceEl.classList.remove('rolling'), 400);

        const color = currentColor();
        const movable = getMovablePieces(color, diceValue);

        if (movable.length === 0) {
            setMessage('No valid moves. Turn passes.');
            setTimeout(() => { nextTurn(); draw(); }, 800);
        } else if (movable.length === 1) {
            movePiece(color, movable[0], diceValue);
        } else {
            waitingForSelection = true;
            setMessage('Click a highlighted piece to move.');
        }
        draw();
    }

    function getMovablePieces(color, dice) {
        const movable = [];
        const p = players[color];
        for (let i = 0; i < 4; i++) {
            const piece = p.pieces[i];
            if (piece.state === 'home') continue;
            if (piece.state === 'base') {
                if (dice === 6) movable.push(i);
            } else if (piece.state === 'loop') {
                if (canMoveOnLoop(color, i, dice)) movable.push(i);
            } else if (piece.state === 'homestretch') {
                if (piece.homePos + dice <= 6) movable.push(i);
            }
        }
        return movable;
    }

    function canMoveOnLoop(color, pieceIdx, dice) {
        const piece = players[color].pieces[pieceIdx];
        const start = startIdx[color];
        let distFromStart = (piece.loopPos - start + 52) % 52;
        let newDist = distFromStart + dice;
        if (newDist > 57) return false;
        if (distFromStart <= 50 && newDist > 50) {
            return (newDist - 51) <= 6;
        }
        if (newDist > 51) return false;
        return true;
    }

    function movePiece(color, pieceIdx, dice) {
        const piece = players[color].pieces[pieceIdx];
        const start = startIdx[color];
        let extraTurn = (dice === 6);

        if (piece.state === 'base' && dice === 6) {
            piece.state = 'loop';
            piece.loopPos = start;
            checkCapture(color, pieceIdx);
            setMessage(cap(color) + ' piece enters the board!');
        } else if (piece.state === 'loop') {
            let distFromStart = (piece.loopPos - start + 52) % 52;
            let newDist = distFromStart + dice;

            if (newDist > 50) {
                let homeSteps = newDist - 51;
                piece.state = 'homestretch';
                piece.loopPos = -1;
                piece.homePos = homeSteps;
                if (homeSteps >= 6) {
                    piece.state = 'home';
                    piece.homePos = 6;
                    players[color].finished++;
                    extraTurn = true;
                    setMessage(cap(color) + ' piece reaches home!');
                    checkWin(color);
                } else {
                    setMessage(cap(color) + ' enters home stretch!');
                }
            } else {
                piece.loopPos = (piece.loopPos + dice) % 52;
                if (checkCapture(color, pieceIdx)) {
                    extraTurn = true;
                    setMessage(cap(color) + ' captures a piece!');
                }
            }
        } else if (piece.state === 'homestretch') {
            piece.homePos += dice;
            if (piece.homePos >= 6) {
                piece.homePos = 6;
                piece.state = 'home';
                players[color].finished++;
                extraTurn = true;
                setMessage(cap(color) + ' piece reaches home!');
                checkWin(color);
            }
        }

        waitingForSelection = false;
        rolled = false;

        if (!gameOver) {
            if (extraTurn) {
                setMessage(getMessage() + ' Extra turn!');
            } else {
                nextTurn();
            }
        }
        updateUI();
        draw();
    }

    function checkCapture(color, pieceIdx) {
        const piece = players[color].pieces[pieceIdx];
        if (piece.state !== 'loop') return false;
        if (safeIndices.has(piece.loopPos)) return false;

        let captured = false;
        for (const oc of ['red','green','yellow','blue']) {
            if (oc === color) continue;
            for (const op of players[oc].pieces) {
                if (op.state === 'loop' && op.loopPos === piece.loopPos) {
                    op.state = 'base';
                    op.loopPos = -1;
                    captured = true;
                }
            }
        }
        return captured;
    }

    function checkWin(color) {
        if (players[color].finished === 4) {
            gameOver = true;
            setMessage(cap(color) + ' wins the game!');
        }
    }

    function nextTurn() {
        currentPlayerIdx = (currentPlayerIdx + 1) % 4;
        rolled = false;
        setMessage(cap(currentColor()) + "'s turn. Roll the dice!");
    }

    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function setMessage(msg) { document.getElementById('message').textContent = msg; }
    function getMessage() { return document.getElementById('message').textContent; }

    function updateUI() {
        const color = currentColor();
        const el = document.getElementById('current-player');
        el.textContent = cap(color);
        el.className = 'player-' + color;
        for (const c of ['red','green','yellow','blue']) {
            document.getElementById('score-' + c).textContent = players[c].finished;
        }
        document.getElementById('roll-btn').disabled = (rolled && !waitingForSelection) || gameOver;
    }

    function cellPos(col, row) {
        return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
    }

    function getPieceScreenPos(color, piece) {
        if (piece.state === 'base') {
            const bp = basePositions[color][piece.baseIdx];
            return cellPos(bp[0], bp[1]);
        } else if (piece.state === 'loop') {
            const cell = path52[piece.loopPos];
            return cellPos(cell[0], cell[1]);
        } else if (piece.state === 'homestretch') {
            const cell = homeStretch[color][piece.homePos - 1];
            return cellPos(cell[0], cell[1]);
        }
        return cellPos(7, 7);
    }

    // ── Drawing ──
    function draw() {
        ctx.clearRect(0, 0, SIZE, SIZE);
        drawBoard();
        drawPieces();
    }

    function drawBoard() {
        ctx.fillStyle = '#f5f0e1';
        ctx.fillRect(0, 0, SIZE, SIZE);

        // Home yards
        const yards = [
            { c: '#e74c3c', l: '#fadbd8', col: 0, row: 9 },
            { c: '#2ecc71', l: '#d5f5e3', col: 0, row: 0 },
            { c: '#f1c40f', l: '#fef9e7', col: 9, row: 0 },
            { c: '#3498db', l: '#d6eaf8', col: 9, row: 9 },
        ];
        const yardColors = ['red','green','yellow','blue'];

        for (let yi = 0; yi < yards.length; yi++) {
            const y = yards[yi];
            ctx.fillStyle = y.c;
            ctx.fillRect(y.col * CELL, y.row * CELL, 6 * CELL, 6 * CELL);
            const m = CELL * 0.8;
            ctx.fillStyle = y.l;
            ctx.fillRect(y.col * CELL + m, y.row * CELL + m, 6 * CELL - m * 2, 6 * CELL - m * 2);

            for (const bp of basePositions[yardColors[yi]]) {
                const pos = cellPos(bp[0], bp[1]);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, CELL * 0.35, 0, Math.PI * 2);
                ctx.fillStyle = '#fff';
                ctx.fill();
                ctx.strokeStyle = y.c;
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }

        // Grid lines for the cross
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 0.5;
        for (let c = 6; c <= 8; c++)
            for (let r = 0; r <= 14; r++)
                ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        for (let r = 6; r <= 8; r++)
            for (let c = 0; c <= 14; c++)
                ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);

        // Home stretch coloring
        const hsC = { red: '#e74c3c', green: '#2ecc71', yellow: '#f1c40f', blue: '#3498db' };
        for (const color of ['red','green','yellow','blue']) {
            ctx.fillStyle = hsC[color];
            ctx.globalAlpha = 0.3;
            for (const cell of homeStretch[color])
                ctx.fillRect(cell[0] * CELL, cell[1] * CELL, CELL, CELL);
            ctx.globalAlpha = 1.0;
        }

        // Path cells
        for (let i = 0; i < 52; i++) {
            const [c, r] = path52[i];
            ctx.fillStyle = '#fff';
            ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
        }

        // Safe spots
        ctx.fillStyle = '#999';
        ctx.font = `${CELL * 0.55}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const si of safeIndices) {
            const [c, r] = path52[si];
            ctx.fillText('\u2605', c * CELL + CELL / 2, r * CELL + CELL / 2);
        }

        // Start position highlights
        for (const color of ['red','green','yellow','blue']) {
            const si = startIdx[color];
            const [c, r] = path52[si];
            ctx.fillStyle = hsC[color];
            ctx.globalAlpha = 0.4;
            ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
            ctx.globalAlpha = 1;
        }

        // Center triangles
        const cx = 7.5 * CELL, cy = 7.5 * CELL;
        const triColors = ['#e74c3c','#2ecc71','#f1c40f','#3498db'];
        const triPoints = [
            [[6,9],[6,6]],  // red: left side
            [[6,6],[9,6]],  // green: top
            [[9,6],[9,9]],  // yellow: right
            [[9,9],[6,9]],  // blue: bottom
        ];
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = triColors[i];
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(triPoints[i][0][0] * CELL, triPoints[i][0][1] * CELL);
            ctx.lineTo(triPoints[i][1][0] * CELL, triPoints[i][1][1] * CELL);
            ctx.closePath();
            ctx.fill();
        }

        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.strokeRect(6 * CELL, 6 * CELL, 3 * CELL, 3 * CELL);
    }

    function drawPieces() {
        const color = currentColor();
        let movableSet = new Set();
        if (waitingForSelection) {
            getMovablePieces(color, diceValue).forEach(i => movableSet.add(color + '-' + i));
        }

        for (const c of ['red','green','yellow','blue']) {
            for (let i = 0; i < 4; i++) {
                const piece = players[c].pieces[i];
                if (piece.state === 'home') continue;

                const pos = getPieceScreenPos(c, piece);
                const off = getStackOffset(c, i);
                const px = pos.x + off.x, py = pos.y + off.y;
                const isMovable = movableSet.has(c + '-' + i);

                if (isMovable) {
                    ctx.beginPath();
                    ctx.arc(px, py, CELL * 0.42, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255,255,0,0.4)';
                    ctx.fill();
                    ctx.strokeStyle = '#ff0';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                }

                ctx.beginPath();
                ctx.arc(px, py, CELL * 0.32, 0, Math.PI * 2);
                ctx.fillStyle = COLORS[c].main;
                ctx.fill();
                ctx.strokeStyle = COLORS[c].dark;
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#fff';
                ctx.font = `bold ${CELL * 0.35}px Arial`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(i + 1, px, py);
            }
        }
    }

    function getStackOffset(color, pieceIdx) {
        const piece = players[color].pieces[pieceIdx];
        let myOrder = 0, count = 0;

        for (const c of ['red','green','yellow','blue']) {
            for (let i = 0; i < 4; i++) {
                if (c === color && i === pieceIdx) { count++; continue; }
                const other = players[c].pieces[i];
                if (other.state === 'home') continue;
                if (samePos(piece, other, color, c)) {
                    if (c < color || (c === color && i < pieceIdx)) myOrder++;
                    count++;
                }
            }
        }
        if (count <= 1) return { x: 0, y: 0 };
        const offsets = [{x:-5,y:-5},{x:5,y:-5},{x:-5,y:5},{x:5,y:5}];
        return offsets[myOrder % 4];
    }

    function samePos(a, b, cA, cB) {
        if (a.state !== b.state) return false;
        if (a.state === 'base') return cA === cB;
        if (a.state === 'loop') return a.loopPos === b.loopPos;
        if (a.state === 'homestretch') return cA === cB && a.homePos === b.homePos;
        return false;
    }

    // ── Click handling ──
    canvas.addEventListener('click', (e) => {
        if (!waitingForSelection) return;
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (SIZE / rect.width);
        const my = (e.clientY - rect.top) * (SIZE / rect.height);

        const color = currentColor();
        for (const idx of getMovablePieces(color, diceValue)) {
            const piece = players[color].pieces[idx];
            const pos = getPieceScreenPos(color, piece);
            const off = getStackOffset(color, idx);
            const dx = mx - (pos.x + off.x), dy = my - (pos.y + off.y);
            if (dx * dx + dy * dy < (CELL * 0.45) ** 2) {
                movePiece(color, idx, diceValue);
                return;
            }
        }
    });

    document.getElementById('roll-btn').addEventListener('click', rollDice);
    document.getElementById('new-game-btn').addEventListener('click', initGame);

    initGame();
})();
