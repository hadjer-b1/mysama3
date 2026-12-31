export const groups={doorbell:["Doorbell","Ding-dong"],knock:["Knock","Tap","Thump, thud"],bell:["Bell","Chime","Bicycle bell"],phone:["Telephone bell ringing","Ringtone"],baby:["Baby cry, infant cry"],whistle:["Whistle","Steam whistle","Whistling"]};
// Short sounds: one window is enough. Longer sounds need 2 of 3. Thresholds are uncalibrated.
export function makeSmoother(threshold=0.2){
  const past=[];
  return categories=>{
    const hit=Object.keys(groups).filter(g=>categories.some(c=>groups[g].includes(c.categoryName)&&c.score>=(g==="knock"?threshold/2:threshold)));
    past.push(hit); if(past.length>3) past.shift();
    return hit.find(g=>["knock","doorbell","bell"].includes(g)||past.filter(h=>h.includes(g)).length>=2)||null;
  };
}
