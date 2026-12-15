// One immutable CSR graph per topology/traffic revision. An edge can
// improve the tentative distance at most once. Heap capacity is E + 1.
typedef unsigned int U;
enum { V = 32768, E = 131072, MODES = 6 };
static U offsets[V+1], destinations[E], predecessors[V], heap_id[E+1];
static double duration[MODES][E], waits[E], prices[MODES][E], distance[V], cost[E+1];
static U size;
#define API __attribute__((visibility("default")))
API U nodes(void){ return (U)offsets; }
API U edges(void){ return (U)destinations; }
API U result(void){ return (U)predecessors; }
API U times(U m){ return (U)duration[m]; }
API U tolls(U m){ return (U)prices[m]; }
API U delays(void){ return (U)waits; }

static void push(double d,U id){
  U i=size++;
  while(i){
    U p=(i-1)/2;
    if(cost[p]<=d)break;
    cost[i]=cost[p];heap_id[i]=heap_id[p];i=p;
  }
  cost[i]=d;heap_id[i]=id;
}
static void pop(void){
  if(!--size)return;
  U i=0;
  double last=cost[size];
  while(2*i+1<size){
    U j=2*i+1;
    if(j+1<size && cost[j+1]<cost[j])j++;
    if(cost[j]>=last)break;
    cost[i]=cost[j];heap_id[i]=heap_id[j];i=j;
  }
  cost[i]=last;heap_id[i]=heap_id[size];
}
// Positive travel times, zero-based nodes, one-based returned edge IDs.
// Keep the exact floating point operation order and stable heap tie policy.
API U routes(U n,U source,U target,U m,double value,double busWait){
  if(n>V || source>=n || m>=MODES || offsets[n]>E)return 0;
  for(U i=0;i<n;i++){distance[i]=__builtin_inf();predecessors[i]=0;}
  size=0;
  push(0,source);distance[source]=0;
  while(size){
    double d=cost[0];U u=heap_id[0];
    pop();
    if(u==target)break;
    if(d!=distance[u])continue;
    for(U j=offsets[u];j<offsets[u+1];j++){
      U v=destinations[j];
      if(distance[v]<=d)continue;
      double delay=waits[j]>0?waits[j]+busWait:0;
      double next=d+duration[m][j]+delay+prices[m][j]/value;
      if(next>=distance[v])continue;
      predecessors[v]=j+1;distance[v]=next;push(next,v);
    }
  }
  return 1;
}
