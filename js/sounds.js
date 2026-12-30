export const groups={doorbell:["Doorbell","Ding-dong"],phone:["Telephone bell ringing","Ringtone"],baby:["Baby cry, infant cry"],whistle:["Whistle","Steam whistle","Whistling"]};
// A group fires when it passes the threshold in 2 of the last 3 windows. Threshold is uncalibrated.
export function makeSmoother(threshold=0.3){
  const past=[];
  return categories=>{
    const hit=Object.keys(groups).filter(g=>categories.some(c=>groups[g].includes(c.categoryName)&&c.score>=threshold));
    past.push(hit); if(past.length>3) past.shift();
    return hit.find(g=>past.filter(h=>h.includes(g)).length>=2)||null;
  };
}
