#include <stdint.h>
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define API extern "C" EMSCRIPTEN_KEEPALIVE
#else
#define API extern "C"
#endif
using Bits=uint64_t;
struct Game {
 int cells[64], pieces[3], tissue[3], score, streak, frenzy, lines, charges, dead, serial, group[64];
 Bits board;
 unsigned rng;
} g,previous;
bool undoable;
unsigned roll(unsigned n){
 auto &s=g.rng;
 s^=s<<13;s^=s>>17;s^=s<<5;
 return s%n;
}
Bits fit(int shape,int x,int y){
 if(x<0||y<0||x>=8||y>=8)return 0;
 Bits mask=0;
 for(int row=0;shape;shape>>=4,row++){
  int bits=(shape&15)<<x;
  if(bits>255||y+row>=8)return 0;
  mask|=Bits(bits)<<(8*(row+y));
 }
 return mask&g.board?0:mask;
}
bool possible(int shape){
 if(shape)for(int i=0;i<64;i++)if(fit(shape,i%8,i/8))return true;
 return false;
}
void deal(){
 constexpr int shapes[]={1,3,17,7,273,51,35,49,19,50,15,4369,39,114,54,99,311,113,547,23,71,819};
 for(int i=0;i<3;i++){
  g.pieces[i]=shapes[roll(sizeof(shapes)/sizeof(int))];
  g.tissue[i]=roll(24)==0?7:1+roll(6);
 }
 if(!(possible(g.pieces[0])||possible(g.pieces[1])||possible(g.pieces[2])))g.pieces[roll(3)]=1;
}
void check(){
 g.dead=1;
 for(auto s:g.pieces)if(possible(s))g.dead=0;
}
API Game* start(unsigned seed){
 g={};g.rng=seed?seed:1;undoable=false;deal();return &g;
}
API int valid(int slot,int x,int y){
 return slot>=0&&slot<3&&fit(g.pieces[slot],x,y)!=0;
}
void erase(int i){
 g.board&=~(Bits(1)<<i);g.cells[i]=g.group[i]=0;
}
API int place(int slot,int x,int y){
 if(!valid(slot,x,y))return 0;
 previous=g;undoable=true;
 Bits m=fit(g.pieces[slot],x,y);
 g.board|=m;g.serial++;
 for(int i=0;i<64;i++)if((m>>i)&1){
  g.cells[i]=g.tissue[slot];g.group[i]=g.serial;g.score++;
 }
 g.lines=0;
 Bits cut=0;
 int n=0;
 for(int i=0;i<16;i++){
  Bits line=i<8?255ULL<<(8*i):0x0101010101010101ULL<<(i-8);
  if((g.board&line)==line){cut|=line;g.lines|=1<<i;n++;}
 }
 for(int i=0;i<64;i++)if((cut>>i)&1)erase(i);
 g.streak=n?g.streak+1:0;
 g.score+=50*n*n*g.streak;
 g.frenzy+=n?10*(n+g.streak-1):-2;
 if(g.frenzy<0)g.frenzy=0;
 if(g.frenzy>100)g.frenzy=100;
 if(n+g.streak>=3&&g.charges<9)g.charges++;
 g.pieces[slot]=0;
 if(!(g.pieces[0]|g.pieces[1]|g.pieces[2]))deal();
 check();return 1;
}
API int power(int kind,int at){
 if(kind<0||kind>7||at<0||at>63||!g.charges)return 0;
 if(kind==4){
  if(!undoable)return 0;
  int remaining=g.charges-1;g=previous;g.charges=remaining;
 }else{
  Bits before=g.board;
  for(int i=0;i<64;i++)if(g.cells[i]){
   int dx=i%8-at%8,dy=i/8-at/8;
   bool hit[]={dx==0,dy==0,dx*dx+dy*dy<=2,dx*dx+dy*dy<=4,false,dx==dy,g.group[i]==g.group[at],true};
   if(hit[kind])erase(i);
  }
  if(g.board==before)return 0;
  g.charges--;
 }
 undoable=false;g.lines=0;check();return 1;
}
