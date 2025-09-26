document.addEventListener('DOMContentLoaded', () => {
    const gridDisplay = document.querySelector('.grid');
    const scoreDisplay = document.getElementById('score');
    const gameOverDisplay = document.getElementById('game-over');
    const restartButton = document.getElementById('restart-button');
    const gridSize = 4;
    let grid = [];
    let score = 0;
    let fireworksTriggered = false;
    let bombActionMode = false;
    let activeBombPosition = null; // Will store {r, c} of the active bomb

    // --- Game Initialization ---
    function setupGame() {
        grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(null));
        score = 0;
        fireworksTriggered = false;
        bombActionMode = false;
        activeBombPosition = null;
        scoreDisplay.textContent = '0';
        gameOverDisplay.classList.remove('visible');
        gridDisplay.innerHTML = '';

        for (let i = 0; i < gridSize * gridSize; i++) {
            const placeholder = document.createElement('div');
            placeholder.className = 'tile-placeholder';
            gridDisplay.appendChild(placeholder);
        }

        addRandomTile();
        addRandomTile();
        renderGrid();
    }

    // --- Rendering ---
    function renderGrid() {
        // Clear existing tiles
        const existingTiles = document.querySelectorAll('.tile');
        existingTiles.forEach(tile => tile.remove());

        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (grid[r][c]) {
                    createTile(r, c, grid[r][c]);
                }
            }
        }
    }

    function createTile(row, col, value) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.dataset.value = value;
        tile.textContent = value === 'bomb' ? '💣' : value;
        tile.style.transform = `translate(${col * 100 + 10}px, ${row * 100 + 10}px)`;

        if (bombActionMode && activeBombPosition && activeBombPosition.r === row && activeBombPosition.c === col) {
            tile.classList.add('bomb-active');
        }
        
        if (value === 'bomb') {
            tile.addEventListener('click', () => handleBombClick(tile, row, col));
        } else if (bombActionMode) {
            tile.style.cursor = 'crosshair';
            tile.addEventListener('click', () => useBombOnTile(row, col));
        }

        gridDisplay.appendChild(tile);
    }

    // --- Game Logic ---
    function addRandomTile() {
        const emptyTiles = [];
        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (!grid[r][c]) {
                    emptyTiles.push({ r, c });
                }
            }
        }

        if (emptyTiles.length > 0) {
            const { r, c } = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
            // 10% chance to spawn a bomb, but only if score > 300
            const spawnBomb = score > 300 && Math.random() < 0.1;
            grid[r][c] = spawnBomb ? 'bomb' : (Math.random() < 0.9 ? 2 : 4);
        }
    }

    function handleKeyPress(e) {
        if (gameOverDisplay.classList.contains('visible')) return;
        if (bombActionMode) return; // Don't move while bomb is active

        let moved = false;
        switch (e.key) {
            case 'ArrowUp': moved = moveUp(); break;
            case 'ArrowDown': moved = moveDown(); break;
            case 'ArrowLeft': moved = moveLeft(); break;
            case 'ArrowRight': moved = moveRight(); break;
            default: return;
        }

        if (moved) {
            addRandomTile();
            renderGrid();
            checkGameOver();
        }
    }

    // --- Movement Functions ---
    function move(getLine, setLine, reverse) {
        let moved = false;
        for (let i = 0; i < gridSize; i++) {
            let line = getLine(i);
            const originalLine = [...line];
            let mergedLine = slideAndMerge(line, reverse);
            if (JSON.stringify(originalLine) !== JSON.stringify(mergedLine)) {
                moved = true;
            }
            setLine(i, mergedLine);
        }
        return moved;
    }

    function moveUp() {
        return move(c => grid.map(r => r[c]), (c, line) => line.forEach((v, r) => grid[r][c] = v), false);
    }

    function moveDown() {
        return move(c => grid.map(r => r[c]), (c, line) => line.forEach((v, r) => grid[r][c] = v), true);
    }

    function moveLeft() {
        return move(r => grid[r], (r, line) => grid[r] = line, false);
    }

    function moveRight() {
        return move(r => grid[r], (r, line) => grid[r] = line, true);
    }

    function slideAndMerge(line, reverse) {
        if (reverse) line.reverse();

        // Slide non-null tiles
        let slid = line.filter(val => val !== null && val !== 'bomb');
        let bombs = line.filter(val => val === 'bomb');

        // Merge numbers
        for (let i = 0; i < slid.length - 1; i++) {
            if (slid[i] === slid[i + 1]) {
                slid[i] *= 2;
                updateScore(slid[i]);
                slid.splice(i + 1, 1);
            }
        }
        
        // Recombine and pad with nulls
        let newLine = [...bombs, ...slid];
        while (newLine.length < gridSize) {
            newLine.push(null);
        }

        if (reverse) newLine.reverse();
        return newLine;
    }

    // --- Bomb Logic ---
    function handleBombClick(tileElement, row, col) {
        // If clicking the currently active bomb, deactivate and remove it.
        if (bombActionMode && activeBombPosition.r === row && activeBombPosition.c === col) {
            grid[row][col] = null; // Consume the bomb
            bombActionMode = false;
            activeBombPosition = null;
            tileElement.classList.remove('bomb-active');
            renderGrid();
            return;
        }

        // If another bomb is already active, do nothing.
        if (bombActionMode) return;

        // Activate the new bomb
        bombActionMode = true;
        activeBombPosition = { r: row, c: col };
        tileElement.classList.add('bomb-active');
        renderGrid(); // Re-render to add cursors to other tiles
    }

    function useBombOnTile(row, col) {
        if (!bombActionMode || grid[row][col] === 'bomb') return;

        // Remove the target tile
        grid[row][col] = null;
        // Remove the bomb tile from its stored position
        grid[activeBombPosition.r][activeBombPosition.c] = null;

        // Reset state
        bombActionMode = false;
        activeBombPosition = null;

        renderGrid();
    }

    // --- Score & Game Over ---
    function updateScore(points) {
        score += points;
        scoreDisplay.textContent = score;

        if (score >= 1000 && !fireworksTriggered) {
            triggerFireworks();
            fireworksTriggered = true;
        }
    }

    function triggerFireworks() {
        const duration = 5 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

        function randomInRange(min, max) {
            return Math.random() * (max - min) + min;
        }

        const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);

            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
    }

    function checkGameOver() {
        if (!canMove()) {
            gameOverDisplay.classList.add('visible');
        }
    }

    function canMove() {
        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (!grid[r][c]) return true; // Empty cell
                if (c < gridSize - 1 && grid[r][c] === grid[r][c + 1] && grid[r][c] !== 'bomb') return true; // Horizontal merge
                if (r < gridSize - 1 && grid[r][c] === grid[r + 1][c] && grid[r][c] !== 'bomb') return true; // Vertical merge
            }
        }
        return false;
    }

    // --- Event Listeners ---
    document.addEventListener('keydown', handleKeyPress);
    restartButton.addEventListener('click', setupGame);

    // --- Start Game ---
    setupGame();
});
