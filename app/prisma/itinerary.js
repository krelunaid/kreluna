// Opening marks and the environments entered on the way to each destination.
const routes=[
  [0,7,6,5],[1,6,5,4],[2,5,6,4],[3,5,6,4],
  [4,6,5,7],[5,7,6,4],[6,7,5,4],[7,6,5,4]
];
export const sets=[-1,0,1,2,6,5,4,3];

export function readingRoute(identity,count){
  const marks=routes[identity].slice(0,count);
  return {marks,flights:marks.slice(1).map(mark=>sets[mark])};
}

export function identity(path) {
  if(path.includes('/citybeam'))return 1;
  if(path.includes('/cosmora'))return 2;
  if(path.includes('/velvet-table'))return 3;
  if(/\/(?:contatt|contact|kontakt)/.test(path))return 4;
  if(/guide|ratgeber|guias|resources|risorse|ressources|recursos/.test(path))return 5;
  if(/automat|process|prozesse|procesos/.test(path))return 6;
  if(/\/(ai-|ia-|ki-|intelligenza-|risonix)/.test(path))return 7;
  return 0;
}
