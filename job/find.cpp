// find: enumerate EVERY twig pair within a budget, store its plant, then fit goals to nice plants and count all answers.
// usage: find pair|joint days budget seconds seed
#include <bits/stdc++.h>
#include <thread>
#include <mutex>
using namespace std; typedef uint64_t u64;
const int DQ[6]={0,1,1,0,-1,-1}, DR[6]={1,0,-1,-1,0,1};
struct Card{int n; int8_t q[7],r[7],d[7],par[7],c[7];}; // c: 0 none 1 A 2 B
struct RS{int8_t q,r,d,eq,er,par,c;}; struct RC{int n; RS s[6][7];};
static void rot(int&q,int&r,int n){while(n--){int a=q+r,b=-q;q=a;r=b;}}
RC rc(const Card&c){RC o;o.n=c.n;for(int h=0;h<6;h++)for(int i=0;i<c.n;i++){int q=c.q[i],r=c.r[i];rot(q,r,h);int d=(c.d[i]+h)%6;o.s[h][i]={(int8_t)q,(int8_t)r,(int8_t)d,(int8_t)(q+DQ[d]),(int8_t)(r+DR[d]),c.par[i],c.c[i]};}return o;}
bool dot(int q,int r){int y2=2*r+q;return q>=-2&&q<=2&&y2>=0&&y2<=6;}
vector<Card> cardsN[8]; // by stems
void gen(int mx,int cols){set<vector<array<int,3>>> seen;function<void(vector<array<int,3>>)> rec=[&](vector<array<int,3>> st){auto k=st;sort(k.begin(),k.end());if(!seen.insert(k).second)return;
  vector<pair<int,int>> nd={{0,0}};for(auto&s:st)nd.push_back({s[0]+DQ[s[2]],s[1]+DR[s[2]]});
  if(st.size()){int n=st.size(),m=1;for(int i=0;i<n;i++)m*=cols;for(int x=0;x<m;x++){Card c;c.n=n;int y=x;for(int i=0;i<n;i++){c.q[i]=st[i][0];c.r[i]=st[i][1];c.d[i]=st[i][2];c.par[i]=-1;for(int j=0;j<=i;j++)if(nd[j].first==st[i][0]&&nd[j].second==st[i][1])c.par[i]=j-1;c.c[i]=y%cols;y/=cols;}cardsN[n].push_back(c);}}
  if((int)st.size()==mx)return;
  for(auto&p:nd)for(int d=0;d<6;d++){int q=p.first+DQ[d],r=p.second+DR[d];if(!dot(q,r)||find(nd.begin(),nd.end(),make_pair(q,r))!=nd.end())continue;auto t=st;t.push_back({p.first,p.second,d});rec(t);}};rec({});}
// frame cells: q -6..6, height 0..11
int cellId[64][64]; vector<pair<int,int>> cells; 
struct M{u64 w[3]={0,0,0};void set(int i){w[i>>6]|=1ull<<(i&63);}bool get(int i)const{return w[i>>6]>>(i&63)&1;}bool operator<(const M&o)const{return memcmp(w,o.w,24)<0;}bool operator==(const M&o)const{return !memcmp(w,o.w,24);}};
struct Rec{M t,u;int a,b;int8_t na,nb;uint8_t fl;uint8_t out;}; //fl 1 white used,2 bare tip,4 joint bud
struct W{int st[64][64]={},es[64][64][3]={},bs[64][64]={},cur=0;uint32_t bm[64][64];
 int segs=0,nodes=0;bool out=false;vector<array<int,5>> sg;bool keep=false;
 void grow(const RC*A,const RC*B,int days,M&t,M&u){cur++;segs=nodes=0;out=false;sg.clear();vector<array<int8_t,4>>&b=b1,&nx=b2;b.clear();b.push_back({0,0,0,1});static thread_local int bstamp[64][64];static thread_local int bc=0;static thread_local uint32_t bmask[64][64];
  st[32][32]=cur;t=M();u=M();
  for(int day=1;day<=days;day++){bc++;nx.clear();auto push=[&](int q,int r,int h,int c){int x=q+32,y=r+32;if(bstamp[x][y]!=bc){bstamp[x][y]=bc;bmask[x][y]=0;}uint32_t m=1u<<(h*2+c-1);if(bmask[x][y]&m)return;bmask[x][y]|=m;nx.push_back({(int8_t)q,(int8_t)r,(int8_t)h,(int8_t)c});};
   for(auto&k:b){const RC*C=k[3]==1?A:B;if(!C){push(k[0],k[1],k[2],k[3]);continue;}unsigned al=0;for(int i=0;i<C->n;i++){const RS&s=C->s[k[2]][i];if(s.par>=0&&!(al>>s.par&1))continue;int q=k[0]+s.q,r=k[1]+s.r,eq=k[0]+s.eq,er=k[1]+s.er;if(2*er+eq<0)continue;al|=1u<<i;
     int x=eq+32,y=er+32;if(st[x][y]!=cur){st[x][y]=cur;nodes++;int id=cellId[x][y];if(id>=0)t.set(id);else out=true;}
     int d=s.d,sq=q,sr=r;if(d>=3){d-=3;sq=eq;sr=er;}int&e=es[sq+32][sr+32][d];if(e!=cur){e=cur;segs++;if(keep)sg.push_back({q,r,s.d,day,k[3]});}
     if(s.c)push(eq,er,s.d,s.c);}}
   swap(b,nx);}
  for(auto&k:b){int id=cellId[k[0]+32][k[1]+32];if(id>=0)u.set(id);}}
 vector<array<int8_t,4>> b1,b2;};
bool bare(const Card&c){for(int i=0;i<c.n;i++){bool ch=false;for(int j=0;j<c.n;j++)if(c.par[j]==i)ch=true;if(!ch&&!c.c[i])return true;}return false;}
bool joint(const Card&c){for(int i=0;i<c.n;i++)for(int j=0;j<c.n;j++)if(c.par[j]==i&&c.c[i])return true;return false;}
bool has(const Card&c,int k){for(int i=0;i<c.n;i++)if(c.c[i]==k)return true;return false;}
int cnt(const Card&c,int k){int n=0;for(int i=0;i<c.n;i++)n+=c.c[i]==k;return n;}
int main(int ac,char**av){bool pair_=string(av[1])=="pair";int days=atoi(av[2]),bud=atoi(av[3]);double secs=atof(av[4]);int seed=atoi(av[5]);
 memset(cellId,-1,sizeof cellId);for(int q=-7;q<=7;q++)for(int y2=0;y2<=22;y2++)if(((y2-q)&1)==0){int r=(y2-q)/2;cellId[q+32][r+32]=cells.size();cells.push_back({q,r});}
 int NC=cells.size(); if(NC>192){fprintf(stderr,"cells %d\n",NC);return 1;}
 gen(pair_?bud-1:bud,pair_?3:2);if(!pair_);
 vector<Card> C;vector<int> st(9);for(int n=1;n<=7;n++){st[n]=C.size();C.insert(C.end(),cardsN[n].begin(),cardsN[n].end());}st[8]=C.size();vector<RC> R;for(auto&c:C)R.push_back(rc(c));
 vector<uint8_t> fw(C.size()),fb(C.size()),fj(C.size());for(size_t i=0;i<C.size();i++){fw[i]=has(C[i],2);fb[i]=bare(C[i]);fj[i]=joint(C[i]);}
 vector<pair<int,int>> jobs;for(int na=1;na<=7;na++)for(int a=st[na];a<st[na+1];a++)jobs.push_back({a,na});
 // A never exceeding budget; with white buds pair with every B (and empty B)
 int NT=4;vector<vector<Rec>> pr(NT);atomic<size_t> nj(0);vector<thread> th;auto t0=chrono::steady_clock::now();auto el=[&]{return chrono::duration<double>(chrono::steady_clock::now()-t0).count();};
 for(int k=0;k<NT;k++)th.emplace_back([&,k]{auto w=make_unique<W>();size_t j;while((j=nj++)<jobs.size()){int a=jobs[j].first,na=jobs[j].second;if(na>bud)continue;Rec r;auto go=[&](int b,int nb){w->grow(&R[a],b<0?nullptr:&R[b],days,r.t,r.u);r.a=a;r.b=b;r.na=na;r.nb=nb;r.fl=(fw[a]&&b>=0?1:0)|((fb[a]||(b>=0&&fb[b]))?2:0)|((fj[a]||(b>=0&&fj[b]))?4:0);r.out=w->out;pr[k].push_back(r);};
   go(-1,0);if(pair_&&fw[a])for(int nb=1;na+nb<=bud;nb++)for(int b=st[nb];b<st[nb+1];b++)go(b,nb);}});
 for(auto&t:th)t.join();vector<Rec> A;{size_t n=0;for(auto&p:pr)n+=p.size();A.reserve(n);for(auto&p:pr){A.insert(A.end(),p.begin(),p.end());vector<Rec>().swap(p);}}
 fprintf(stderr,"%s days %d budget %d: %zu twigs-with-buds, %zu pairs, %.1fs\n",av[1],days,bud,C.size(),A.size(),el());
 auto X=[&](int i){return cells[i].first*0.8660254;};auto Y=[&](int i){return cells[i].second+cells[i].first/2.0;};
 auto dist=[&](int i,int j){int q=cells[i].first-cells[j].first,r=cells[i].second-cells[j].second;return (abs(q)+abs(r)+abs(q+r))/2;};
 auto mir=[&](int i){int q=cells[i].first,r=cells[i].second;return cellId[-q+32][r+q+32];};
 size_t NW=(A.size()+63)/64;vector<vector<u64>> UB(NC,vector<u64>(NW)),TB(NC,vector<u64>(NW));{th.clear();for(int k=0;k<NT;k++)th.emplace_back([&,k]{for(size_t w=NW*k/NT;w<NW*(k+1)/NT;w++)for(size_t i=w*64;i<min(A.size(),w*64+64);i++)for(int z=0;z<3;z++){for(u64 x=A[i].t.w[z];x;x&=x-1)TB[z*64+__builtin_ctzll(x)][w]|=1ull<<(i&63);for(u64 x=A[i].u.w[z];x;x&=x-1)UB[z*64+__builtin_ctzll(x)][w]|=1ull<<(i&63);}});for(auto&t:th)t.join();}
 fprintf(stderr,"bitsets %.1fs\n",el());
 // candidates
 vector<int> cand;{auto w=make_unique<W>();M t,u;for(size_t i=0;i<A.size();i++){auto&r=A[i];if(r.out)continue;const Card&a=C[r.a];
   if(pair_){if(r.b<0||!(r.fl&2)||r.na+r.nb<5||r.na+r.nb>bud)continue;const Card&b=C[r.b];if(cnt(a,1)<1||cnt(a,1)>2||cnt(a,2)>3||cnt(b,1)||!cnt(b,2)||r.nb<2||r.na<2)continue;bool good=a.d[0]==0||a.par[1]==-1;int pk=0;bool up0=false;for(int j=0;j<a.n;j++){if(a.par[j]==-1&&a.d[j]==0)up0=true;if(a.c[j]==1){pk++;if(a.d[j]!=0)good=false;}}if(!good||pk!=1||!up0||r.nb<3)continue;}
   else {if(!fj[r.a]||r.na<2)continue;}
   int n=0,as=0;double mx=0,my=0;for(int k=0;k<NC;k++)if(r.t.get(k)){n++;if(!r.t.get(mir(k)))as++;mx=max(mx,fabs(X(k)));my=max(my,Y(k));}
   if(as<n*0.45||mx>6.1||my<(pair_?7:4.5))continue;
   w->grow(&R[r.a],r.b<0?nullptr:&R[r.b],days,t,u);int s=w->segs;if(pair_?(s<55||s>200):(s<14||s>90))continue;if(s-w->nodes>s*0.16)continue;
   if(!pair_){const Card&c=a;int ds=0;for(int j=0;j<c.n;j++)ds|=1<<c.d[j];/* twig itself lopsided */set<pair<int,int>> S;for(int j=0;j<c.n;j++)S.insert({c.q[j]+DQ[c.d[j]],c.r[j]+DR[c.d[j]]});bool sym=true;for(auto&p:S)if(!S.count({-p.first,p.second+p.first}))sym=false;if(sym)continue;}
   cand.push_back(i);}}
 fprintf(stderr,"candidates %zu %.1fs\n",cand.size(),el());if(cand.empty())return 0;
 struct Out{double sc;string js;u64 key;};vector<Out> outs;mutex mu;th.clear();double tEnd=el()+secs;atomic<long> trials(0),nbad(0);
 for(int k=0;k<NT;k++)th.emplace_back([&,k]{mt19937 g(seed*100+k);auto w=make_unique<W>();w->keep=true;auto rnd=[&](int n){return (int)(g()%n);};
  while(el()<tEnd){int ci=cand[rnd(cand.size())];const Rec c=A[ci];trials++;
   vector<int> bl,dr,ne;for(int i=0;i<NC;i++){double y=Y(i);if(y<1.4||fabs(X(i))>6||y>11)continue;if(c.u.get(i))bl.push_back(i);int tn=0;for(int d=0;d<6;d++){int id=cellId[cells[i].first+DQ[d]+32][cells[i].second+DR[d]+32];if(id>=0&&c.t.get(id))tn++;}if(c.t.get(i)&&!c.u.get(i))dr.push_back(i);if(!c.t.get(i)&&tn>=2)ne.push_back(i);}
   if(bl.size()<2)continue;
   for(int rep=0;rep<(pair_?1:4);rep++){vector<int> gb,gd,gn;auto ok=[&](int i){for(auto*v:{&gb,&gd,&gn})for(int j:*v)if(dist(i,j)<2)return false;return true;};
   // start: an extreme ring
   double an=rnd(628)/100.0;int f=-1;double bv=-1e9;for(int i:bl){double v=X(i)*cos(an)+(Y(i)-5)*fabs(sin(an));if(v>bv){bv=v;f=i;}}if(pair_){const Card&a=C[c.a];for(int j=0;j<a.n;j++)if(a.c[j]==1){int q=(a.q[j]+DQ[a.d[j]])*days,r=(a.r[j]+DR[a.d[j]])*days;int id=cellId[q+32][r+32];if(id>=0&&Y(id)<=11&&fabs(X(id))<=6)f=id;}}gb.push_back(f);
   vector<int> S;int w0=f>>6;u64 b0=1ull<<(f&63);int f2=-1;an+=2+rnd(200)/100.0;bv=-1e9;for(int i:bl)if(ok(i)){double v=X(i)*cos(an)+(Y(i)-5)*fabs(sin(an));if(v>bv){bv=v;f2=i;}}if(f2<0)continue;gb.push_back(f2);int w1=f2>>6;u64 b1=1ull<<(f2&63);
   for(size_t w=0;w<NW;w++)for(u64 x=UB[f][w]&UB[f2][w];x;x&=x-1)S.push_back(w*64+__builtin_ctzll(x));
   int NB=2+rnd(2),ND=pair_?(NB==3?1+rnd(2):2):rnd(3),NN=pair_?2+rnd(2):rnd(3);if(NB+ND>5)ND--;vector<int> order;for(int i=2;i<NB;i++)order.push_back(0);for(int i=0;i<ND;i++)order.push_back(1);for(int i=0;i<NN;i++)order.push_back(2);shuffle(order.begin(),order.end(),g);
   for(int ty:order){auto&pool=ty==0?bl:ty==1?dr:ne;vector<pair<int,int>> sc;for(int i:pool){if(!ok(i))continue;if(ty<2&&find(gb.begin(),gb.end(),i)!=gb.end())continue;int n=0;size_t stp=max<size_t>(1,S.size()/3000);for(size_t j=0;j<S.size();j+=stp){auto&r=A[S[j]];int bd=pair_?((r.fl&3)!=3):!(r.fl&4);n+=(1+bd*15)*(ty==0?r.u.get(i):ty==1?r.t.get(i):!r.t.get(i));}sc.push_back({n,i});}if(sc.empty())break;sort(sc.begin(),sc.end());int p=sc[rnd(min<int>(3,sc.size()))].second;(ty==0?gb:ty==1?gd:gn).push_back(p);vector<int> S2;for(int s:S){auto&r=A[s];if(ty==0?r.u.get(p):ty==1?r.t.get(p):!r.t.get(p))S2.push_back(s);}S.swap(S2);}
   if(S.size()>(pair_?30:6)||S.size()<1)continue;bool bad=false;int par=9;set<pair<M,M>> pl;for(int s:S){auto&r=A[s];if(pair_?((r.fl&3)!=3):!(r.fl&4))bad=true;par=min(par,r.na+r.nb);pl.insert({r.t,r.u});}if(bad||(pair_&&par<5)){nbad++;continue;}
   // drop goals that are not needed (nests kept if they cut anything)
   auto count=[&](vector<int>&b,vector<int>&d,vector<int>&n){int c=0;for(size_t w=0;w<NW;w++){u64 x=~0ull;if(w==NW-1&&(A.size()&63))x=(1ull<<(A.size()&63))-1;for(int i:b)x&=UB[i][w];for(int i:d)x&=TB[i][w];for(int i:n)x&=~TB[i][w];c+=__builtin_popcountll(x);}return c;};
   for(auto*v:{&gd,&gb,&gn})for(size_t i=0;i<v->size();){int x=(*v)[i];v->erase(v->begin()+i);if((int)gb.size()>0&&count(gb,gd,gn)==(int)S.size())continue;v->insert(v->begin()+i,x);i++;}
   if(!pair_&&gb.empty())continue;
   if(pair_&&gn.empty())continue;
   M t,u;w->grow(&R[c.a],c.b<0?nullptr:&R[c.b],days,t,u);int sg=w->segs;int as=0,n=0;for(int i=0;i<NC;i++)if(c.t.get(i)){n++;if(!c.t.get(mir(i)))as++;}
   double mind=99;vector<int> all=gb;all.insert(all.end(),gd.begin(),gd.end());all.insert(all.end(),gn.begin(),gn.end());for(size_t i=0;i<all.size();i++)for(size_t j=0;j<i;j++)mind=min(mind,(double)dist(all[i],all[j]));
   double sc=mind*1.0-(double)all.size()*0.5+(pl.size()>=2&&pl.size()<=8?2:0)+(S.size()<=12?1:0)-(c.na+c.nb-par)*1.0-(sg-(w->nodes))*1.0/sg*10+ (pair_?par*0.5+(cnt(C[c.a],1)==1?1:0):0);
   ostringstream o;auto L=[&](vector<int>&v){o<<"[";for(size_t i=0;i<v.size();i++)o<<(i?",":"")<<"["<<cells[v[i]].first<<","<<cells[v[i]].second<<"]";o<<"]";};auto KC=[&](int i){if(i<0){o<<"null";return;}const Card&q=C[i];o<<"[";for(int j=0;j<q.n;j++)o<<(j?",":"")<<"["<<(int)q.q[j]<<","<<(int)q.r[j]<<","<<(int)q.d[j]<<","<<(int)q.c[j]<<"]";o<<"]";};
   o<<"{\"score\":"<<sc<<",\"days\":"<<days<<",\"budget\":"<<bud<<",\"answers\":"<<S.size()<<",\"plants\":"<<pl.size()<<",\"par\":"<<par<<",\"stems\":"<<sg<<",\"asym\":"<<(double)as/n<<",\"blooms\":";L(gb);o<<",\"drops\":";L(gd);o<<",\"nests\":";L(gn);o<<",\"A\":";KC(c.a);o<<",\"B\":";KC(c.b);o<<",\"all\":[";for(size_t i=0;i<S.size();i++){if(i)o<<",";o<<"[";KC(A[S[i]].a);o<<",";KC(A[S[i]].b);o<<"]";}o<<"],\"segs\":[";for(size_t i=0;i<w->sg.size();i++){auto&s=w->sg[i];o<<(i?",":"")<<"["<<s[0]<<","<<s[1]<<","<<s[2]<<","<<s[3]<<","<<s[4]<<"]";}o<<"]}";
   u64 key=hash<string>()(string((char*)c.t.w,24));lock_guard<mutex> l(mu);outs.push_back({sc,o.str(),key});}}});
 for(auto&t:th)t.join();sort(outs.begin(),outs.end(),[](auto&a,auto&b){return a.sc>b.sc;});set<u64> seen;int n=0;fprintf(stderr,"trials %ld bad %ld kept %zu\n",trials.load(),nbad.load(),outs.size());for(auto&o:outs){if(!seen.insert(o.key).second)continue;puts(o.js.c_str());if(++n>=60)break;}
}
