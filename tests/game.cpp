#include "../logic/game.cpp"
#include <cassert>
int main(){
 start(4);g.pieces[0]=51;
 assert(!place(0,-1,0)&&!place(0,7,7)&&place(0,6,6)&&!valid(0,0,0));
 start(2);g.board=254|0x0101010101010100ULL;g.pieces[0]=1;
 assert(place(0,0,0)&&g.lines==257&&!g.board&&g.score==201&&g.charges==1);
 assert(power(4,0)&&g.board&&g.score==0&&!power(4,0));
 for(int k=0;k<8;k++)if(k!=4){
 start(22);g.pieces[0]=51;place(0,3,3);g.charges=1;
 assert(power(k,27)&&!g.cells[27]&&!g.charges);
 }
 for(int seed=1;seed<100;seed++){
 start(seed);
 for(int t=0;t<300&&!g.dead;t++){
 int j=0;while(j<192&&!valid(j/64,j%8,(j/8)%8))j++;
 assert(j<192&&place(j/64,j%8,(j/8)%8));
 for(int i=0;i<64;i++)assert(bool(g.cells[i])==bool((g.board>>i)&1));
 }
 }
}
