const boardEl=document.getElementById('board'),moveList=document.getElementById('moveList'),statusEl=document.getElementById('status');
const glyph={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
let board,turn,selected,lastMove,history,gameOver,whiteSeconds,blackSeconds,timer,flipped=false,pendingPromotion=null,captured={w:[],b:[]};let aiThinking=false;
function initial(){return [ ['b r','b n','b b','b q','b k','b b','b n','b r'],['b p','b p','b p','b p','b p','b p','b p','b p'],['','','','','','','',''],['','','','','','','',''],['','','','','','','',''],['','','','','','','',''],['w p','w p','w p','w p','w p','w p','w p','w p'],['w r','w n','w b','w q','w k','w b','w n','w r'] ].map(r=>r.map(s=>s?s.split(' '):null));}
function reset(){board=initial();turn='w';selected=null;lastMove=null;history=[];gameOver=false;whiteSeconds=600;blackSeconds=600;captured={w:[],b:[]};clearInterval(timer);updateTimers();timer=setInterval(()=>{if(gameOver)return;if(turn==='w')whiteSeconds--;else blackSeconds--;updateTimers();if(whiteSeconds<=0||blackSeconds<=0){gameOver=true;statusEl.textContent=`${turn==='w'?'Black':'White'} wins on time`;clearInterval(timer)}},1000);render()}
function clone(){return board.map(r=>r.map(p=>p?[...p]:null));}
function inBounds(r,c){return r>=0&&r<8&&c>=0&&c<8}
function pseudoMoves(r,c,br=board, attacks=false){const p=br[r][c];if(!p)return[];let [color,type]=p,out=[];const add=(rr,cc)=>{if(!inBounds(rr,cc))return false;if(!br[rr][cc]){out.push([rr,cc]);return true}if(br[rr][cc][0]!==color||attacks)out.push([rr,cc]);return false};
 if(type==='p'){let dir=color==='w'?-1:1,start=color==='w'?6:1;if(attacks){for(let dc of[-1,1])if(inBounds(r+dir,c+dc))out.push([r+dir,c+dc])}else{if(inBounds(r+dir,c)&&!br[r+dir][c]){out.push([r+dir,c]);if(r===start&&!br[r+2*dir][c])out.push([r+2*dir,c])}for(let dc of[-1,1]){let rr=r+dir,cc=c+dc;if(inBounds(rr,cc)&&br[rr][cc]&&br[rr][cc][0]!==color)out.push([rr,cc])}}}
 if(type==='n')for(let [dr,dc]of[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-1]])add(r+dr,c+dc);
 if(type==='b'||type==='r'||type==='q'){let dirs=[];if(type==='b'||type==='q')dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);if(type==='r'||type==='q')dirs.push([-1,0],[1,0],[0,-1],[0,1]);for(let[dr,dc]of dirs){for(let k=1;k<8;k++){let rr=r+dr*k,cc=c+dc*k;if(!inBounds(rr,cc))break;if(!br[rr][cc])out.push([rr,cc]);else{if(br[rr][cc][0]!==color||attacks)out.push([rr,cc]);break}}}}
 if(type==='k')for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)add(r+dr,c+dc);
 return out}
function findKing(br,color){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(br[r][c]&&br[r][c][0]===color&&br[r][c][1]==='k')return[r,c];return[-1,-1]}
function attacked(br,r,c,by){for(let rr=0;rr<8;rr++)for(let cc=0;cc<8;cc++)if(br[rr][cc]&&br[rr][cc][0]==by&&pseudoMoves(rr,cc,br,true).some(m=>m[0]==r&&m[1]==c))return true;return false}
function isInCheck(color,br=board){let[r,c]=findKing(br,color);return r>=0&&attacked(br,r,c,color==='w'?'b':'w')}
function legalMoves(r,c){return pseudoMoves(r,c).filter(([rr,cc])=>{let nb=clone();nb[rr][cc]=nb[r][c];nb[r][c]=null;return !isInCheck(turn,nb)});}
function hasLegalMoves(color){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(board[r][c]&&board[r][c][0]==color){let old=turn;turn=color;if(legalMoves(r,c).length)return turn=old,true;turn=old}return false}
function render(){boardEl.innerHTML='';let valid=selected?legalMoves(...selected):[];let check=isInCheck(turn);for(let displayR=0;displayR<8;displayR++)for(let displayC=0;displayC<8;displayC++){let r=flipped?7-displayR:displayR,c=flipped?7-displayC:displayC,p=board[r][c],sq=document.createElement('div');sq.className='square '+((r+c)%2?'dark':'light');if(selected&&selected[0]==r&&selected[1]==c)sq.classList.add('selected');if(lastMove&&((lastMove[0]==r&&lastMove[1]==c)||(lastMove[2]==r&&lastMove[3]==c)))sq.classList.add('last');if(valid.some(m=>m[0]==r&&m[1]==c)){sq.classList.add(p?'capture':'valid')}if(check&&p&&p[0]==turn&&p[1]=='k')sq.classList.add('check');if(p){let piece=document.createElement('span');piece.className='piece '+(p[0]=='w'?'white-piece':'black-piece');piece.textContent=glyph[p[0]][p[1]];sq.appendChild(piece)}sq.onclick=()=>clickSquare(r,c);boardEl.appendChild(sq)}updateCaptured();renderHistory();document.getElementById('clockWhite').classList.toggle('active',turn==='w');document.getElementById('clockBlack').classList.toggle('active',turn==='b');if(!gameOver){if(check)statusEl.textContent=`${turn==='w'?'White':'Black'} is in check`;else statusEl.textContent=`${turn==='w'?'White':'Black'} to move`}}
function clickSquare(r,c){if(gameOver)return;let p=board[r][c];if(selected){let moves=legalMoves(...selected);let ok=moves.some(m=>m[0]==r&&m[1]==c);if(ok){move(selected[0],selected[1],r,c);return}if(p&&p[0]==turn){selected=[r,c];render();return}selected=null;render();return}if(p&&p[0]==turn){selected=[r,c];render();}}
function move(r,c,rr,cc,autoType){let piece=board[r][c];let capturedPiece=board[rr][cc];let snapshot={board:clone(),turn,history:history.map(x=>[...x]),captured:{w:[...captured.w],b:[...captured.b]},lastMove};if(capturedPiece){captured[capturedPiece[0]].push(capturedPiece[1])}board[rr][cc]=piece;board[r][c]=null;if(piece[1]==='p'&&(rr==0||rr==7)){if(autoType){board[rr][cc]=[piece[0],autoType]}else{pendingPromotion={r,c,rr,cc,piece,snapshot};showPromotion(piece[0]);return}}finishMove(snapshot,r,c,rr,cc,piece,capturedPiece);}
function finishMove(snapshot,r,c,rr,cc,piece,capturedPiece){history.push({piece:[piece[0],piece[1]],from:[r,c],to:[rr,cc],capture:capturedPiece?true:false,promotion:board[rr][cc][1],snapshot});lastMove=[r,c,rr,cc];turn=turn==='w'?'b':'w';selected=null;render();if(!hasLegalMoves(turn)){gameOver=true;if(isInCheck(turn))statusEl.textContent=`Checkmate — ${turn==='w'?'Black':'White'} wins`;else statusEl.textContent='Draw — stalemate';return}if(turn==='b'&&!gameOver){aiThinking=true;statusEl.textContent='Black is thinking…';setTimeout(makeAiMove,500)}}
function notation(h){const names={k:'K',q:'Q',r:'R',b:'B',n:'N',p:''};let file=['a','b','c','d','e','f','g','h'];let s=names[h.piece[1]]+(h.capture?'x':'')+file[h.to[1]]+(8-h.to[0])+(h.promotion&&h.promotion!='p'?'='+h.promotion.toUpperCase():'');return s}
function renderHistory(){moveList.innerHTML='';for(let i=0;i<history.length;i+=2){let row=document.createElement('div');row.className='move-row';row.innerHTML=`<span class="move-num">${i/2+1}</span><span class="move-cell">${notation(history[i])}</span><span class="move-cell">${history[i+1]?notation(history[i+1]):''}</span>`;moveList.appendChild(row)}moveList.scrollTop=moveList.scrollHeight}
function updateCaptured(){for(let color of['w','b']){let el=document.getElementById(color=='w'?'topCaptured':'bottomCaptured');let arr=captured[color].sort((a,b)=>'qrbn p'.indexOf(a)-'qrbn p'.indexOf(b));el.textContent=arr.map(t=>glyph[color=== 'w'?'b':'w'][t]).join('')}}
function updateTimers(){document.getElementById('timeWhite').textContent=format(whiteSeconds);document.getElementById('timeBlack').textContent=format(blackSeconds)}function format(n){n=Math.max(0,n);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function showPromotion(color){let el=document.getElementById('promotion'),opts=document.getElementById('promotionOptions');opts.innerHTML='';el.classList.add('show');for(let t of['q','r','b','n']){let b=document.createElement('button');b.textContent=glyph[color][t];b.onclick=()=>{el.classList.remove('show');let p=pendingPromotion;pendingPromotion=null;p.piece=[p.piece[0],p.piece[1]];board[p.rr][p.cc]=[p.piece[0],t];finishMove(p.snapshot,p.r,p.c,p.rr,p.cc,[p.piece[0],t],board[p.rr][p.cc][0]?[p.piece[0],t]:null)};opts.appendChild(b)}}
function makeAiMove(){
  if(gameOver||turn!=='b')return;
  let candidates=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    if(board[r][c]&&board[r][c][0]==='b'){
      for(let m of legalMoves(r,c)){
        let target=board[m[0]][m[1]];
        let gain=target?{q:9,r:5,b:3,n:3,p:1,k:100}[target[1]]:0;
        let score=gain*10+Math.random()*8;
        if(m[0]>r)score+=1;
        candidates.push({r,c,rr:m[0],cc:m[1],score});
      }
    }
  }
  aiThinking=false;
  if(!candidates.length){render();return}
  candidates.sort((a,b)=>b.score-a.score);
  let pick=candidates[0];
  move(pick.r,pick.c,pick.rr,pick.cc);
}
board=initial();reset();
document.getElementById('resetBtn').onclick=()=>reset();document.getElementById('flipBtn').onclick=()=>{flipped=!flipped;render()};document.getElementById('undoBtn').onclick=()=>{if(!history.length)return;let h=history.pop(),s=h.snapshot;board=s.board;turn=s.turn;history=s.history;captured=s.captured;lastMove=s.lastMove;gameOver=false;clearInterval(timer);timer=setInterval(()=>{if(!gameOver){if(turn==='w')whiteSeconds--;else blackSeconds--;updateTimers()}},1000);selected=null;render()};
