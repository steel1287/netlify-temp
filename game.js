class GomokuGame {
    constructor() {
        this.canvas = document.getElementById('chessboard');
        this.ctx = this.canvas.getContext('2d');
        this.boardSize = 19; // 默认19×19棋盘
        this.cellSize = 0;
        this.boardMargin = 20;
        
        this.gameState = 'playing'; // playing, paused, ended
        this.currentPlayer = 'black'; // black, white
        this.board = [];
        this.moveHistory = [];
        this.winningLine = [];
        this.lastHoverPos = null; // 记录上一次悬停位置
        
        // 音效
        this.sounds = {
            place: new Audio('sounds/place.mp3'),
            win: new Audio('sounds/win.mp3')
        };
        
        // 配置
        this.config = {
            enableSound: true,
            enableAnimations: true
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.newGame(); // 先初始化棋盘
        this.resizeCanvas(); // 再调整画布大小
        
        // 监听窗口大小变化
        window.addEventListener('resize', () => this.resizeCanvas());
    }
    
    setupEventListeners() {
        // 棋盘点击事件
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        
        // 控制按钮事件
        document.getElementById('newGame').addEventListener('click', () => this.newGame());
        document.getElementById('undo').addEventListener('click', () => this.undoMove());
        document.getElementById('pause').addEventListener('click', () => this.togglePause());
        document.getElementById('saveGame').addEventListener('click', () => this.saveGame());
        document.getElementById('loadGame').addEventListener('click', () => this.loadGame());
        document.getElementById('modalConfirm').addEventListener('click', () => this.hideModal());
        
        // 设置变更事件
        document.getElementById('boardSize').addEventListener('change', (e) => {
            this.boardSize = parseInt(e.target.value);
            this.newGame();
        });
        
        document.getElementById('enableSound').addEventListener('change', (e) => {
            this.config.enableSound = e.target.checked;
        });
        
        document.getElementById('enableAnimations').addEventListener('change', (e) => {
            this.config.enableAnimations = e.target.checked;
        });
        
        // 鼠标移动事件（悬停效果）
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => this.clearHoverEffect());
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const maxSize = Math.min(container.clientWidth, container.clientHeight) - 40;
        
        this.canvas.width = maxSize;
        this.canvas.height = maxSize;
        
        this.cellSize = (maxSize - 2 * this.boardMargin) / (this.boardSize - 1);
        
        // 只有在棋盘已经初始化的情况下才重绘
        if (this.board && this.board.length > 0) {
            this.drawBoard();
        }
    }
    
    newGame() {
        this.gameState = 'playing';
        this.currentPlayer = 'black';
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
        this.moveHistory = [];
        this.winningLine = [];
        
        this.updateUI();
        this.drawBoard();
        
        console.log('新游戏开始，棋盘尺寸:', this.boardSize);
    }
    
    handleCanvasClick(e) {
        if (this.gameState !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const gridPos = this.getGridPosition(x, y);
        if (gridPos && this.isValidMove(gridPos.row, gridPos.col)) {
            this.makeMove(gridPos.row, gridPos.col);
        }
    }
    
    handleMouseMove(e) {
        if (this.gameState !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.drawHoverEffect(x, y);
    }
    
    clearHoverEffect() {
        this.drawBoard();
    }
    
    getGridPosition(x, y) {
        // 计算最近的交叉点
        const gridX = Math.round((x - this.boardMargin) / this.cellSize);
        const gridY = Math.round((y - this.boardMargin) / this.cellSize);
        
        // 检查是否在有效范围内
        if (gridX >= 0 && gridX < this.boardSize && gridY >= 0 && gridY < this.boardSize) {
            return { row: gridY, col: gridX };
        }
        return null;
    }
    
    isValidMove(row, col) {
        return this.board && this.board[row] && this.board[row][col] === null;
    }
    
    makeMove(row, col) {
        this.board[row][col] = this.currentPlayer;
        this.moveHistory.push({ row, col, player: this.currentPlayer });
        
        // 播放音效
        if (this.config.enableSound) {
            this.sounds.place.currentTime = 0;
            this.sounds.place.play().catch(e => console.log('音效播放失败:', e));
        }
        
        // 先重绘整个棋盘，确保清除任何残留内容
        this.drawBoard();
        
        // 检查胜负
        if (this.checkWin(row, col)) {
            this.gameState = 'ended';
            this.showWinMessage();
            
            if (this.config.enableSound) {
                this.sounds.win.currentTime = 0;
                this.sounds.win.play().catch(e => console.log('胜利音效播放失败:', e));
            }
        } else {
            // 切换玩家
            this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        }
        
        this.updateUI();
    }
    
    drawBoard() {
        const ctx = this.ctx;
        const size = this.canvas.width;
        
        // 清空画布
        ctx.clearRect(0, 0, size, size);
        
        // 绘制棋盘背景
        ctx.fillStyle = '#d4b483';
        ctx.fillRect(0, 0, size, size);
        
        // 绘制网格线
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < this.boardSize; i++) {
            const pos = this.boardMargin + i * this.cellSize;
            
            // 横线
            ctx.beginPath();
            ctx.moveTo(this.boardMargin, pos);
            ctx.lineTo(size - this.boardMargin, pos);
            ctx.stroke();
            
            // 竖线
            ctx.beginPath();
            ctx.moveTo(pos, this.boardMargin);
            ctx.lineTo(pos, size - this.boardMargin);
            ctx.stroke();
        }
        
        // 绘制天元和星位（传统五子棋标记）
        this.drawStarPoints();
        
        // 重绘所有棋子
        this.redrawAllPieces();
        
        // 绘制胜利连线
        if (this.winningLine.length > 0) {
            this.drawWinningLine();
        }
    }
    
    drawStarPoints() {
        const ctx = this.ctx;
        const center = Math.floor(this.boardSize / 2);
        
        ctx.fillStyle = '#8b4513';
        
        // 天元（中心点）
        if (this.boardSize % 2 === 1) {
            this.drawStarPoint(center, center);
        }
        
        // 四角星位（对于19×19棋盘）
        if (this.boardSize === 19) {
            const starPoints = [3, 9, 15];
            for (let i of starPoints) {
                for (let j of starPoints) {
                    if (i !== center || j !== center) {
                        this.drawStarPoint(i, j);
                    }
                }
            }
        }
    }
    
    drawStarPoint(row, col) {
        const ctx = this.ctx;
        const x = this.boardMargin + col * this.cellSize;
        const y = this.boardMargin + row * this.cellSize;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawHoverEffect(x, y) {
        // 保存当前Canvas状态
        this.ctx.save();
        
        // 只重绘悬停效果区域，而不是整个棋盘
        const gridPos = this.getGridPosition(x, y);
        
        // 清除之前的悬停效果
        if (this.lastHoverPos) {
            const { row, col } = this.lastHoverPos;
            const hoverX = this.boardMargin + col * this.cellSize;
            const hoverY = this.boardMargin + row * this.cellSize;
            
            // 只重绘该位置的棋子和网格
            this.redrawCell(row, col);
        }
        
        // 绘制新的悬停效果 - 移除虚线圆圈，改为简单的点标记
        if (gridPos && this.isValidMove(gridPos.row, gridPos.col)) {
            const hoverX = this.boardMargin + gridPos.col * this.cellSize;
            const hoverY = this.boardMargin + gridPos.row * this.cellSize;
            
            // 简单的点标记，无动画效果
            this.ctx.fillStyle = this.currentPlayer === 'black' ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.3)';
            
            this.ctx.beginPath();
            this.ctx.arc(hoverX, hoverY, 3, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 保存当前悬停位置
            this.lastHoverPos = gridPos;
        } else {
            this.lastHoverPos = null;
        }
        
        // 恢复Canvas状态
        this.ctx.restore();
    }
    
    redrawCell(row, col) {
        const ctx = this.ctx;
        const x = this.boardMargin + col * this.cellSize;
        const y = this.boardMargin + row * this.cellSize;
        const cellSize = this.cellSize;
        
        // 保存当前状态
        ctx.save();
        
        // 清除该单元格区域
        ctx.clearRect(x - cellSize/2, y - cellSize/2, cellSize, cellSize);
        
        // 重绘网格交叉点
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 1;
        
        // 绘制横线片段
        ctx.beginPath();
        ctx.moveTo(x - cellSize/2, y);
        ctx.lineTo(x + cellSize/2, y);
        ctx.stroke();
        
        // 绘制竖线片段
        ctx.beginPath();
        ctx.moveTo(x, y - cellSize/2);
        ctx.lineTo(x, y + cellSize/2);
        ctx.stroke();
        
        // 如果有棋子，重绘棋子
        if (this.board && this.board[row] && this.board[row][col]) {
            this.drawPiece(row, col, this.board[row][col]);
        }
        
        // 恢复状态
        ctx.restore();
    }
    
    drawPiece(row, col, player) {
        const ctx = this.ctx;
        const x = this.boardMargin + col * this.cellSize;
        const y = this.boardMargin + row * this.cellSize;
        const radius = this.cellSize * 0.4;
        
        // 保存当前Canvas状态
        ctx.save();
        
        // 棋子阴影
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        
        // 棋子渐变
        const gradient = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
        
        if (player === 'black') {
            gradient.addColorStop(0, '#666');
            gradient.addColorStop(1, '#000');
        } else {
            gradient.addColorStop(0, '#fff');
            gradient.addColorStop(1, '#ddd');
        }
        
        ctx.fillStyle = gradient;
        
        // 绘制棋子
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 白棋边框
        if (player === 'white') {
            ctx.strokeStyle = '#999';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        
        // 恢复Canvas状态（自动重置阴影等属性）
        ctx.restore();
        
        // 移除动画效果调用，直接绘制棋子
        // 不再调用animatePiecePlacement方法
    }
    
    animatePiecePlacement(x, y, radius, player) {
        const canvas = document.createElement('canvas');
        canvas.width = radius * 2 * 3;
        canvas.height = radius * 2 * 3;
        const ctx = canvas.getContext('2d');
        
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: absolute;
            left: ${x - radius * 1.5}px;
            top: ${y - radius * 1.5}px;
            width: ${radius * 3}px;
            height: ${radius * 3}px;
            pointer-events: none;
            z-index: 10;
        `;
        
        const boardContainer = this.canvas.parentElement;
        boardContainer.appendChild(overlay);
        
        let scale = 0;
        const duration = 300; // 动画时长（毫秒）
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 缓动函数
            scale = this.easeOutBack(progress);
            
            // 清空画布
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // 绘制放大的棋子
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const currentRadius = radius * scale;
            
            // 棋子渐变
            const gradient = ctx.createRadialGradient(
                centerX - 2, centerY - 2, 0,
                centerX, centerY, currentRadius
            );
            
            if (player === 'black') {
                gradient.addColorStop(0, '#888');
                gradient.addColorStop(1, '#000');
            } else {
                gradient.addColorStop(0, '#fff');
                gradient.addColorStop(1, '#ccc');
            }
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
            ctx.fill();
            
            // 白棋边框
            if (player === 'white') {
                ctx.strokeStyle = '#666';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
            
            // 更新 overlay
            overlay.innerHTML = '';
            overlay.appendChild(canvas);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // 动画结束，移除 overlay
                setTimeout(() => {
                    if (overlay.parentNode) {
                        overlay.parentNode.removeChild(overlay);
                    }
                }, 100);
            }
        };
        
        requestAnimationFrame(animate);
    }
    
    easeOutBack(x) {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    
    redrawAllPieces() {
        // 检查棋盘是否已初始化
        if (!this.board || this.board.length === 0) return;
        
        for (let row = 0; row < this.boardSize; row++) {
            // 检查行是否存在
            if (!this.board[row]) continue;
            
            for (let col = 0; col < this.boardSize; col++) {
                // 检查单元格是否存在
                if (this.board[row][col]) {
                    this.drawPiece(row, col, this.board[row][col]);
                }
            }
        }
    }
    
    checkWin(row, col) {
        const player = this.board[row][col];
        const directions = [
            [0, 1],   // 水平
            [1, 0],   // 垂直
            [1, 1],   // 右下对角线
            [1, -1]   // 左下对角线
        ];
        
        for (let [dx, dy] of directions) {
            let count = 1;
            let line = [{row, col}];
            
            // 正向检查
            for (let i = 1; i <= 4; i++) {
                const newRow = row + i * dx;
                const newCol = col + i * dy;
                if (this.isValidPosition(newRow, newCol) && this.board[newRow][newCol] === player) {
                    count++;
                    line.push({row: newRow, col: newCol});
                } else {
                    break;
                }
            }
            
            // 反向检查
            for (let i = 1; i <= 4; i++) {
                const newRow = row - i * dx;
                const newCol = col - i * dy;
                if (this.isValidPosition(newRow, newCol) && this.board[newRow][newCol] === player) {
                    count++;
                    line.unshift({row: newRow, col: newCol});
                } else {
                    break;
                }
            }
            
            if (count >= 5) {
                this.winningLine = line;
                return true;
            }
        }
        
        return false;
    }
    
    isValidPosition(row, col) {
        return row >= 0 && row < this.boardSize && col >= 0 && col < this.boardSize;
    }
    
    drawWinningLine() {
        if (this.winningLine.length === 0) return;
        
        const ctx = this.ctx;
        
        // 保存当前Canvas状态
        ctx.save();
        
        const first = this.winningLine[0];
        const last = this.winningLine[this.winningLine.length - 1];
        
        const startX = this.boardMargin + first.col * this.cellSize;
        const startY = this.boardMargin + first.row * this.cellSize;
        const endX = this.boardMargin + last.col * this.cellSize;
        const endY = this.boardMargin + last.row * this.cellSize;
        
        // 绘制胜利连线
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        
        // 为胜利棋子添加高亮效果
        this.winningLine.forEach(({row, col}) => {
            const x = this.boardMargin + col * this.cellSize;
            const y = this.boardMargin + row * this.cellSize;
            
            // 移除动态高亮效果，使用静态高亮
            ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
            
            ctx.beginPath();
            ctx.arc(x, y, this.cellSize * 0.5, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // 恢复Canvas状态（自动重置阴影等属性）
        ctx.restore();
        
        // 添加胜利连线动画
        if (this.config.enableAnimations && !this.winningLineAnimation) {
            this.animateWinningLine();
        }
    }
    
    animateWinningLine() {
        this.winningLineAnimation = true;
        const line = [...this.winningLine];
        
        // 创建胜利特效元素
        const victoryEffect = document.createElement('div');
        victoryEffect.className = 'victory-message';
        victoryEffect.textContent = `${this.currentPlayer === 'black' ? '黑方' : '白方'}获胜！`;
        victoryEffect.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            z-index: 100;
            font-size: 2em;
            padding: 20px 40px;
            border-radius: 15px;
            animation: victoryPulse 2s ease-in-out infinite;
        `;
        
        document.querySelector('.board-container').appendChild(victoryEffect);
        
        // 3秒后移除特效
        setTimeout(() => {
            if (victoryEffect.parentNode) {
                victoryEffect.parentNode.removeChild(victoryEffect);
            }
        }, 3000);
    }
    
    undoMove() {
        if (this.moveHistory.length === 0 || this.gameState === 'ended') return;
        
        const lastMove = this.moveHistory.pop();
        this.board[lastMove.row][lastMove.col] = null;
        
        // 切换回上一个玩家
        this.currentPlayer = lastMove.player;
        
        // 清除任何动画状态
        this.winningLine = [];
        this.gameState = 'playing';
        
        // 完全重绘棋盘，确保清除所有残留内容
        this.drawBoard();
        
        this.updateUI();
    }
    
    togglePause() {
        const pauseBtn = document.getElementById('pause');
        
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            pauseBtn.textContent = '继续';
            this.canvas.style.opacity = '0.5';
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            pauseBtn.textContent = '暂停';
            this.canvas.style.opacity = '1';
        }
        
        this.updateUI();
    }
    
    saveGame() {
        const gameData = {
            boardSize: this.boardSize,
            board: this.board,
            currentPlayer: this.currentPlayer,
            moveHistory: this.moveHistory,
            gameState: this.gameState,
            winningLine: this.winningLine,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('gomoku_save', JSON.stringify(gameData));
        this.showModal('游戏已保存', '您的游戏进度已成功保存！');
    }
    
    loadGame() {
        const savedData = localStorage.getItem('gomoku_save');
        if (!savedData) {
            this.showModal('未找到保存', '没有找到保存的游戏进度。');
            return;
        }
        
        try {
            const gameData = JSON.parse(savedData);
            
            this.boardSize = gameData.boardSize;
            this.board = gameData.board;
            this.currentPlayer = gameData.currentPlayer;
            this.moveHistory = gameData.moveHistory;
            this.gameState = gameData.gameState;
            this.winningLine = gameData.winningLine;
            
            // 更新棋盘尺寸选择
            document.getElementById('boardSize').value = this.boardSize;
            
            this.resizeCanvas();
            this.updateUI();
            
            this.showModal('游戏已加载', '成功加载保存的游戏进度！');
        } catch (error) {
            this.showModal('加载失败', '加载游戏进度时出现错误。');
            console.error('加载游戏失败:', error);
        }
    }
    
    updateUI() {
        // 更新当前玩家显示
        const playerIndicator = document.querySelector('.player-indicator');
        playerIndicator.className = `player-indicator ${this.currentPlayer}`;
        playerIndicator.textContent = this.currentPlayer === 'black' ? '黑方' : '白方';
        
        // 更新游戏状态
        const gameStatus = document.querySelector('.game-status');
        if (this.gameState === 'ended') {
            gameStatus.textContent = '游戏结束';
            gameStatus.style.background = 'rgba(231, 76, 60, 0.1)';
            gameStatus.style.color = '#e74c3c';
        } else if (this.gameState === 'paused') {
            gameStatus.textContent = '游戏暂停';
            gameStatus.style.background = 'rgba(243, 156, 18, 0.1)';
            gameStatus.style.color = '#f39c12';
        } else {
            gameStatus.textContent = '游戏进行中';
            gameStatus.style.background = 'rgba(39, 174, 96, 0.1)';
            gameStatus.style.color = '#27ae60';
        }
        
        // 更新悔棋按钮状态
        document.getElementById('undo').disabled = this.moveHistory.length === 0 || this.gameState === 'ended';
        
        // 更新历史记录
        this.updateMoveHistory();
    }
    
    updateMoveHistory() {
        const historyContainer = document.getElementById('moveHistory');
        
        if (this.moveHistory.length === 0) {
            historyContainer.innerHTML = '<div class="history-empty">暂无落子记录</div>';
            return;
        }
        
        let html = '';
        this.moveHistory.forEach((move, index) => {
            const moveNumber = index + 1;
            const position = `(${String.fromCharCode(65 + move.col)}, ${move.row + 1})`;
            
            html += `
                <div class="move-item">
                    <span class="move-number">${moveNumber}</span>
                    <span class="move-position">${position}</span>
                    <div class="move-player ${move.player}"></div>
                </div>
            `;
        });
        
        historyContainer.innerHTML = html;
        historyContainer.scrollTop = historyContainer.scrollHeight;
    }
    
    showWinMessage() {
        const winner = this.currentPlayer === 'black' ? '黑方' : '白方';
        const message = `${winner}获胜！连续五子达成！`;
        this.showModal('游戏结束', message);
    }
    
    showModal(title, message) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').textContent = message;
        document.getElementById('gameModal').style.display = 'block';
    }
    
    hideModal() {
        document.getElementById('gameModal').style.display = 'none';
    }
}

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new GomokuGame();
});

// 错误处理
window.addEventListener('error', (e) => {
    console.error('游戏错误:', e.error);
});