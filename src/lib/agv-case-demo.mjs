// Fictional educational inputs, not production data or controller logic.
export const dailyDemo = [
 {day:1,a:34,b:29},{day:2,a:38,b:33},{day:3,a:35,b:32},{day:4,a:40,b:37},
 {day:5,a:39,b:35},{day:6,a:43,b:38},{day:7,a:41,b:37},{day:8,a:44,b:40}
];
export function summarizeDays(days){
 const totals=days.map(d=>d.a+d.b);
 return {days:days.length,total:totals.reduce((a,b)=>a+b,0),average:totals.reduce((a,b)=>a+b,0)/days.length,peak:Math.max(...totals),shiftA:days.reduce((s,d)=>s+d.a,0),shiftB:days.reduce((s,d)=>s+d.b,0)};
}
export function missionDemo({ready,occupied,liftReady}){
 if(!ready)return {state:'WAIT',reason:'공정 준비 신호 대기',node:0};
 if(occupied)return {state:'WAIT',reason:'공유 구역 점유 · 신규 미션 보류',node:1};
 if(!liftReady)return {state:'WAIT',reason:'작업 조건 확인 대기',node:2};
 return {state:'COMPLETE',reason:'예시 작업 완료 · 진출',node:4};
}
export function wakeDemo(mode){
 if(mode==='bridge')return {state:'PROTOTYPE',logs:['TX  demo/wake/robot-a','CHECK  구독 형식 불일치','RELAY  예시 메시지 변환 및 재발행','RX  가상 응답 확인','DECISION  우회책 검토용 · 미배포']};
 if(mode==='fixed')return {state:'OK',logs:['TX  demo/wake/robot-a','CHECK  업데이트된 수신 환경','RX  가상 응답 확인','DECISION  추가 중계 없이 정상 흐름']};
 return {state:'NO RESPONSE',logs:['TX  demo/wake/robot-a','CHECK  수신 측 형식 처리 이상','WAIT  응답 없음','ACTION  송수신 기록 및 버전 확인']};
}
