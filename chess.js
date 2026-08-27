(function(){
const WHITE = 'w', BLACK = 'b';
const PIECE_UNICODE = {
  wK:'♔', wQ:'♕', wR:'♖', wB:'♗', wN:'♘', wP:'♙',
  bK:'♚', bQ:'♛', bR:'♜', bB:'♝', bN:'♞', bP:'♟'
};

function makeInitialBoard(){
  const b = Array.from({length:8},()=>Array(8).fill(null));
  const back = ['R','N','B','Q','K','B','N','R'];
  for(let f=0; f<8; f++){
    b[0][f] = {type:back[f], color:WHITE};
    b[1][f] = {type:'P', color:WHITE};
    b[6][f] = {type:'P', color:BLACK};
    b[7][f] = {type:back[f], color:BLACK};
  }
  return b;
}

let state = {
  board: makeInitialBoard(),
  turn: WHITE,
  castling: {wK:true, wQ:true, bK:true, bQ:true},
  epTarget: null,
  halfmove: 0,
  history: [],
};

let humanSide = WHITE;
let selected = null;
let legalTargets = [];
let boardFlipped = false;
let gameOver = false;
let searchDepth = 6;

const boardEl = document.getElementById('board');
const statusBox = document.getElementById('statusBox');
const statLine = document.getElementById('statLine');
const moveListEl = document.getElementById('moveList');
const captWhiteEl = document.getElementById('captWhite');
const captBlackEl = document.getElementById('captBlack');

function cloneBoard(b){ return b.map(row => row.map(c => c ? {type:c.type, color:c.color} : null)); }
function inBounds(r,f){ return r>=0 && r<8 && f>=0 && f<8; }
function findKing(board, color){
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const p = board[r][f];
    if(p && p.type==='K' && p.color===color) return {r,f};
  }
  return null;
}
function isSquareAttacked(board, r, f, byColor){
  const dir = byColor===WHITE ? 1 : -1;
  const pr = r - dir;
  for(const df of [-1,1]){
    const pf = f+df;
    if(inBounds(pr,pf)){
      const p = board[pr][pf];
      if(p && p.color===byColor && p.type==='P') return true;
    }
  }
  const knightMoves = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  for(const [dr,df] of knightMoves){
    const rr=r+dr, ff=f+df;
    if(inBounds(rr,ff)){
      const p = board[rr][ff];
      if(p && p.color===byColor && p.type==='N') return true;
    }
  }
  for(let dr=-1;dr<=1;dr++) for(let df=-1;df<=1;df++){
    if(dr===0&&df===0) continue;
    const rr=r+dr, ff=f+df;
    if(inBounds(rr,ff)){
      const p = board[rr][ff];
      if(p && p.color===byColor && p.type==='K') return true;
    }
  }
  const straight = [[1,0],[-1,0],[0,1],[0,-1]];
  for(const [dr,df] of straight){
    let rr=r+dr, ff=f+df;
    while(inBounds(rr,ff)){
      const p = board[rr][ff];
      if(p){
        if(p.color===byColor && (p.type==='R'||p.type==='Q')) return true;
        break;
      }
      rr+=dr; ff+=df;
    }
  }
  const diag = [[1,1],[1,-1],[-1,1],[-1,-1]];
  for(const [dr,df] of diag){
    let rr=r+dr, ff=f+df;
    while(inBounds(rr,ff)){
      const p = board[rr][ff];
      if(p){
        if(p.color===byColor && (p.type==='B'||p.type==='Q')) return true;
        break;
      }
      rr+=dr; ff+=df;
    }
  }
  return false;
}
function isInCheck(board, color){
  const k = findKing(board, color);
  if(!k) return false;
  const enemy = color===WHITE ? BLACK : WHITE;
  return isSquareAttacked(board, k.r, k.f, enemy);
}
function genPieceMoves(board, r, f, castling, epTarget){
  const p = board[r][f];
  if(!p) return [];
  const moves = [];
  const color = p.color;
  const enemy = color===WHITE ? BLACK : WHITE;
  function addIfOk(rr, ff, opts){
    if(!inBounds(rr,ff)) return false;
    const target = board[rr][ff];
    if(target && target.color===color) return false;
    moves.push(Object.assign({from:{r,f}, to:{r:rr,f:ff}, piece:p.type, color, captured: target ? target.type : null}, opts||{}));
    return !target;
  }
  if(p.type==='P'){
    const dir = color===WHITE ? 1 : -1;
    const startRow = color===WHITE ? 1 : 6;
    const promoRow = color===WHITE ? 7 : 0;
    if(inBounds(r+dir,f) && !board[r+dir][f]){
      if(r+dir===promoRow){
        for(const promo of ['Q','R','B','N']) moves.push({from:{r,f}, to:{r:r+dir,f}, piece:'P', color, captured:null, promotion:promo});
      } else {
        moves.push({from:{r,f}, to:{r:r+dir,f}, piece:'P', color, captured:null});
        if(r===startRow && !board[r+2*dir][f]) moves.push({from:{r,f}, to:{r:r+2*dir,f}, piece:'P', color, captured:null, doubleStep:true});
      }
    }
    for(const df of [-1,1]){
      const rr=r+dir, ff=f+df;
      if(!inBounds(rr,ff)) continue;
      const target = board[rr][ff];
      if(target && target.color===enemy){
        if(rr===promoRow){
          for(const promo of ['Q','R','B','N']) moves.push({from:{r,f}, to:{r:rr,f:ff}, piece:'P', color, captured:target.type, promotion:promo});
        } else {
          moves.push({from:{r,f}, to:{r:rr,f:ff}, piece:'P', color, captured:target.type});
        }
      } else if(epTarget && epTarget.r===rr && epTarget.f===ff){
        moves.push({from:{r,f}, to:{r:rr,f:ff}, piece:'P', color, captured:'P', enPassant:true});
      }
    }
  } else if(p.type==='N'){
    const knightMoves = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
    for(const [dr,df] of knightMoves) addIfOk(r+dr,f+df);
  } else if(p.type==='B' || p.type==='R' || p.type==='Q'){
    let dirs = [];
    if(p.type==='B' || p.type==='Q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
    if(p.type==='R' || p.type==='Q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
    for(const [dr,df] of dirs){
      let rr=r+dr, ff=f+df;
      while(addIfOk(rr,ff)){ rr+=dr; ff+=df; }
    }
  } else if(p.type==='K'){
    for(let dr=-1;dr<=1;dr++) for(let df=-1;df<=1;df++){
      if(dr===0&&df===0) continue;
      addIfOk(r+dr,f+df);
    }
    const home = color===WHITE ? 0 : 7;
    if(r===home && f===4){
      const enemy2 = color===WHITE ? BLACK : WHITE;
      const canK = color===WHITE ? castling.wK : castling.bK;
      const canQ = color===WHITE ? castling.wQ : castling.bQ;
      if(canK && !board[home][5] && !board[home][6] && board[home][7] && board[home][7].type==='R' && board[home][7].color===color){
        if(!isSquareAttacked(board,home,4,enemy2) && !isSquareAttacked(board,home,5,enemy2) && !isSquareAttacked(board,home,6,enemy2)){
          moves.push({from:{r,f}, to:{r:home,f:6}, piece:'K', color, captured:null, castle:'K'});
        }
      }
      if(canQ && !board[home][1] && !board[home][2] && !board[home][3] && board[home][0] && board[home][0].type==='R' && board[home][0].color===color){
        if(!isSquareAttacked(board,home,4,enemy2) && !isSquareAttacked(board,home,3,enemy2) && !isSquareAttacked(board,home,2,enemy2)){
          moves.push({from:{r,f}, to:{r:home,f:2}, piece:'K', color, captured:null, castle:'Q'});
        }
      }
    }
  }
  return moves;
}
function genAllPseudoMoves(board, color, castling, epTarget){
  let moves = [];
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const p = board[r][f];
    if(p && p.color===color) moves = moves.concat(genPieceMoves(board, r, f, castling, epTarget));
  }
  return moves;
}
function applyMove(board, move, castling, epTarget){
  const newBoard = cloneBoard(board);
  const newCastling = Object.assign({}, castling);
  let newEp = null;
  const piece = newBoard[move.from.r][move.from.f];
  newBoard[move.from.r][move.from.f] = null;
  if(move.enPassant){
    const capR = move.color===WHITE ? move.to.r-1 : move.to.r+1;
    newBoard[capR][move.to.f] = null;
  }
  if(move.promotion){
    newBoard[move.to.r][move.to.f] = {type:move.promotion, color:move.color};
  } else {
    newBoard[move.to.r][move.to.f] = piece;
  }
  if(move.castle==='K'){
    const home = move.color===WHITE ? 0 : 7;
    newBoard[home][5] = newBoard[home][7];
    newBoard[home][7] = null;
  } else if(move.castle==='Q'){
    const home = move.color===WHITE ? 0 : 7;
    newBoard[home][3] = newBoard[home][0];
    newBoard[home][0] = null;
  }
  if(move.piece==='K'){
    if(move.color===WHITE){ newCastling.wK=false; newCastling.wQ=false; }
    else { newCastling.bK=false; newCastling.bQ=false; }
  }
  if(move.piece==='R'){
    if(move.color===WHITE && move.from.r===0 && move.from.f===0) newCastling.wQ=false;
    if(move.color===WHITE && move.from.r===0 && move.from.f===7) newCastling.wK=false;
    if(move.color===BLACK && move.from.r===7 && move.from.f===0) newCastling.bQ=false;
    if(move.color===BLACK && move.from.r===7 && move.from.f===7) newCastling.bK=false;
  }
  if(move.captured==='R'){
    if(move.to.r===0 && move.to.f===0) newCastling.wQ=false;
    if(move.to.r===0 && move.to.f===7) newCastling.wK=false;
    if(move.to.r===7 && move.to.f===0) newCastling.bQ=false;
    if(move.to.r===7 && move.to.f===7) newCastling.bK=false;
  }
  if(move.doubleStep){
    const midR = (move.from.r + move.to.r)/2;
    newEp = {r:midR, f:move.from.f};
  }
  return {board:newBoard, castling:newCastling, epTarget:newEp};
}
function genLegalMoves(board, color, castling, epTarget){
  const pseudo = genAllPseudoMoves(board, color, castling, epTarget);
  const legal = [];
  for(const m of pseudo){
    const res = applyMove(board, m, castling, epTarget);
    if(!isInCheck(res.board, color)) legal.push(m);
  }
  return legal;
}
function gameStatus(board, color, castling, epTarget){
  const legal = genLegalMoves(board, color, castling, epTarget);
  const check = isInCheck(board, color);
  if(legal.length===0) return check ? 'checkmate' : 'stalemate';
  return check ? 'check' : 'normal';
}

const PIECE_VALUE = {P:100, N:320, B:330, R:500, Q:900, K:20000};
const PST = {
  P:[0,0,0,0,0,0,0,0,5,10,10,-20,-20,10,10,5,5,-5,-10,0,0,-10,-5,5,0,0,0,20,20,0,0,0,5,5,10,25,25,10,5,5,10,10,20,30,30,20,10,10,50,50,50,50,50,50,50,50,0,0,0,0,0,0,0,0],
  N:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,5,5,0,-20,-40,-30,5,10,15,15,10,5,-30,-30,0,15,20,20,15,0,-30,-30,5,15,20,20,15,5,-30,-30,0,10,15,15,10,0,-30,-40,-20,0,0,0,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  B:[-20,-10,-10,-10,-10,-10,-10,-20,-10,5,0,0,0,0,5,-10,-10,10,10,10,10,10,10,-10,-10,0,10,10,10,10,0,-10,-10,5,5,10,10,5,5,-10,-10,0,5,10,10,5,0,-10,-10,0,0,0,0,0,0,0,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  R:[0,0,0,5,5,0,0,0,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,5,10,10,10,10,10,10,5,0,0,0,0,0,0,0,0],
  Q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  K:[20,30,10,0,0,10,30,20,20,20,0,0,0,0,20,20,-10,-20,-20,-20,-20,-20,-20,-10,-20,-30,-30,-40,-40,-30,-30,-20,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30]
};
function countMaterial(board){
  let total = 0;
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){ const p=board[r][f]; if(p && p.type!=='K') total += PIECE_VALUE[p.type]; }
  return total;
}
function evaluateBoard(board, sideToMove){
  let score = 0;
  const endgame = countMaterial(board) < 2600;
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const p = board[r][f];
    if(!p) continue;
    const val = PIECE_VALUE[p.type];
    let table = p.type==='K' && endgame ? PST.K : PST[p.type];
    const idx = p.color===WHITE ? r*8+f : (7-r)*8+f;
    const pstVal = table[idx];
    score += p.color===WHITE ? val + pstVal : -(val + pstVal);
  }
  return sideToMove===WHITE ? score : -score;
}

const openingBook = {
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1':['e2e4'],
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1':['e7e5'],
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2':['b8c6'],
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2':['d2d4'],
  'rnbqkbnr/pp1ppppp/8/2p5/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2':['c5d4'],
};
function getOpeningMove(fen){ return openingBook[fen] ? openingBook[fen][0] : null; }

let nodeCount = 0, ttable = new Map();
const MATE_SCORE = 100000;
function boardKey(board, color, castling, ep){ let s=color; for(let r=0;r<8;r++) for(let f=0;f<8;f++){ const p=board[r][f]; s += p ? p.color+p.type : '--'; } s += (castling.wK?1:0)+(castling.wQ?1:0)+(castling.bK?1:0)+(castling.bQ?1:0); s += ep ? ('e'+ep.r+ep.f) : 'e-'; return s; }
function moveScore(move){ let score = 0; if(move.promotion) score += 900; if(move.captured) score += 1000 + (PIECE_VALUE[move.captured] - PIECE_VALUE[move.piece]/10); if(move.castle) score += 50; return score; }
function orderMoves(moves){ return moves.slice().sort((a,b)=> moveScore(b)-moveScore(a)); }
function quiescence(board, color, castling, ep, alpha, beta, depthLimit){
  nodeCount++;
  let standPat = evaluateBoard(board, color);
  if(depthLimit===0) return standPat;
  if(standPat >= beta) return beta;
  if(alpha < standPat) alpha = standPat;
  const moves = orderMoves(genLegalMoves(board, color, castling, ep).filter(m=>m.captured));
  for(const move of moves){
    const res = applyMove(board, move, castling, ep);
    const score = -quiescence(res.board, color===WHITE ? BLACK : WHITE, res.castling, res.epTarget, -beta, -alpha, depthLimit-1);
    if(score >= beta) return beta;
    if(score > alpha) alpha = score;
  }
  return alpha;
}
function search(board, color, castling, ep, depth, alpha, beta, ply){
  if(depth===0) return quiescence(board, color, castling, ep, alpha, beta, 3);
  const key = boardKey(board, color, castling, ep) + ':' + depth + ':' + ply;
  const cached = ttable.get(key);
  if(cached && cached.depth >= depth) return cached.score;
  let legal = genLegalMoves(board, color, castling, ep);
  if(legal.length===0) return isInCheck(board, color) ? -MATE_SCORE+ply : 0;
  legal = orderMoves(legal);
  let best = -Infinity;
  for(const move of legal){
    const res = applyMove(board, move, castling, ep);
    const score = -search(res.board, color===WHITE ? BLACK : WHITE, res.castling, res.epTarget, depth-1, -beta, -alpha, ply+1);
    if(score > best) best = score;
    if(best > alpha) alpha = best;
    if(alpha >= beta) break;
  }
  ttable.set(key, {depth, score:best});
  return best;
}
function findBestMove(board, color, castling, ep, depth){
  const fen = boardToFen(board, color, castling, ep);
  const openingMove = getOpeningMove(fen);
  if(openingMove){ return openingMove; }
  const legal = genLegalMoves(board, color, castling, ep);
  if(!legal.length) return null;
  let best = null, bestScore = -Infinity;
  for(const move of orderMoves(legal)){
    const res = applyMove(board, move, castling, ep);
    const score = -search(res.board, color===WHITE ? BLACK : WHITE, res.castling, res.epTarget, depth-1, -Infinity, Infinity, 1);
    if(score > bestScore){ bestScore=score; best=move; }
  }
  return best;
}
function boardToFen(board, turn, castling, ep){
  let fen = '';
  for(let r=0;r<8;r++){
    let empty=0;
    for(let f=0;f<8;f++){
      const p = board[r][f];
      if(!p){ empty++; }
      else { if(empty) fen += empty; empty=0; fen += p.color===WHITE ? p.type.toUpperCase() : p.type.toLowerCase(); }
    }
    if(empty) fen += empty;
    if(r<7) fen += '/';
  }
  fen += ` ${turn} `;
  fen += `${castling.wK?'K':''}${castling.wQ?'Q':''}${castling.bK?'k':''}${castling.bQ?'q':''}` || '-';
  fen += ` ${ep ? 'a1' : '-'} 0 1`;
  return fen;
}
function makeMove(move){
  const moveResult = applyMove(state.board, move, state.castling, state.epTarget);
  state.board = moveResult.board;
  state.castling = moveResult.castling;
  state.epTarget = moveResult.epTarget;
  state.turn = state.turn===WHITE ? BLACK : WHITE;
  state.history.push(move);
  state.halfmove++;
  if(move.captured || move.piece==='P') state.halfmove = 0;
}
function renderBoard(){
  boardEl.innerHTML = '';
  const board = state.board;
  const rows = boardFlipped ? [0,1,2,3,4,5,6,7] : [7,6,5,4,3,2,1,0];
  const cols = boardFlipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const legal = legalTargets;
  for(const r of rows){
    for(const f of cols){
      const sq = document.createElement('div');
      sq.className = 'sq ' + ((r+f)%2===0 ? 'dark' : 'light');
      sq.dataset.r = r; sq.dataset.f = f;
      const piece = board[r][f];
      if(piece){
        const span = document.createElement('span'); span.className='piece'; span.textContent = PIECE_UNICODE[piece.color + piece.type]; sq.appendChild(span); }
      if(selected && selected.r===r && selected.f===f){ sq.classList.add('selected'); }
      const isTarget = legal.some(m => m.to.r===r && m.to.f===f);
      if(isTarget){
        const marker = document.createElement('div');
        marker.className = legal.some(m => m.captured && m.to.r===r && m.to.f===f) ? 'ring' : 'dot';
        sq.appendChild(marker);
      }
      const c = document.createElement('span'); c.className='coord ' + (f===cols[cols.length-1] ? 'rank' : 'file'); c.textContent = f===cols[cols.length-1] ? r+1 : 'abcdefgh'[f]; sq.appendChild(c);
      sq.addEventListener('click', onSquareClick);
      boardEl.appendChild(sq);
    }
  }
  updateStatus();
}
function updateStatus(){
  if(gameOver){
    statusBox.textContent = 'Game over.'; statusBox.className='status over';
  } else if(state.turn===humanSide){
    statusBox.textContent = 'Your turn.'; statusBox.className='status';
  } else {
    statusBox.textContent = 'Engine thinking…'; statusBox.className='status think';
  }
  moveListEl.innerHTML = state.history.map((m,i)=>`${i%2===0 ? '<div><span class="mv-num">'+(i/2+1)+'.</span> ' : ''}${m.from.r===null?'':m.from.r}${m.from.f===null?'':m.from.f}` ).join('');
}
function onSquareClick(e){
  if(gameOver || state.turn!==humanSide) return;
  const r = Number(e.currentTarget.dataset.r); const f = Number(e.currentTarget.dataset.f);
  if(!selected){
    const piece = state.board[r][f];
    if(piece && piece.color===humanSide){
      selected = {r,f};
      legalTargets = genLegalMoves(state.board, humanSide, state.castling, state.epTarget).filter(m => m.from.r===r && m.from.f===f);
      renderBoard();
    }
  } else {
    const move = legalTargets.find(m => m.to.r===r && m.to.f===f);
    if(move){
      makeMove(move);
      selected = null; legalTargets = [];
      renderBoard();
      if(!gameOver && state.turn!==humanSide){
        setTimeout(engineMove, 350);
      }
    } else {
      selected = null; legalTargets = [];
      renderBoard();
    }
  }
}
function engineMove(){
  if(gameOver || state.turn===humanSide) return;
  const move = findBestMove(state.board, state.turn, state.castling, state.epTarget, searchDepth);
  if(move){
    makeMove(move);
    renderBoard();
  }
}
function newGame(){
  state = {board: makeInitialBoard(), turn: WHITE, castling:{wK:true,wQ:true,bK:true,bQ:true}, epTarget:null, halfmove:0, history:[]};
  humanSide = document.getElementById('sideSelect').value;
  searchDepth = Number(document.getElementById('depthSelect').value);
  boardFlipped = humanSide===BLACK;
  gameOver = false; selected = null; legalTargets = [];
  renderBoard();
  if(humanSide===BLACK){ setTimeout(engineMove, 250); }
}

document.getElementById('newGameBtn').addEventListener('click', newGame);
document.getElementById('undoBtn').addEventListener('click', ()=>{ state.history.pop(); state.history.pop(); state = {board: makeInitialBoard(), turn: WHITE, castling:{wK:true,wQ:true,bK:true,bQ:true}, epTarget:null, halfmove:0, history:[]}; renderBoard(); });
document.getElementById('flipBtn').addEventListener('click', ()=>{ boardFlipped = !boardFlipped; renderBoard(); });
document.getElementById('depthSelect').addEventListener('change', (e)=>{ searchDepth = Number(e.target.value); });
newGame();
})();
