export const names=['小熊 · 拥抱','小猫 · 想念','小兔 · 快乐','小鹿 · 好运','企鹅 · 搞怪','爱心 · 特别','礼物 · 惊喜','星星 · 祝愿'];
export function portrait(i){
 if(i==null)return '';
 const coat=['#db9965','#f7b05e','#ffe9e2','#c57b4c','#577693','#ef7481','#74b8ac','#ffd36d'][i];
 const ear=[
 '<circle cx="26" cy="31" r="14"/><circle cx="26" cy="31" r="8" fill="#ffc59f"/>',
 '<path d="M17 48 Q10 2 25 17 L44 32Z"/><path fill="#fc9391" d="M22 37 L21 23 34 32Z"/>',
 '<ellipse cx="35" cy="26" rx="11" ry="24" transform="rotate(-16 35 26)"/><ellipse fill="#ffaeb0" cx="35" cy="26" rx="5" ry="17" transform="rotate(-16 35 26)"/>',
 '<path fill="none" stroke="#f9ce95" stroke-width="6" stroke-linecap="round" d="M39 39Q25 24 30 10 M31 26 L19 21"/><ellipse cx="20" cy="36" rx="13" ry="7" transform="rotate(30 20 36)"/>',''][i]||'';
 const special=[
 '<path d="M50 92 C-30 41 22 1 50 32 C78 1 130 41 50 92"/>',
 '<rect x="15" y="34" width="70" height="53" rx="10"/><path stroke="#ffc374" stroke-width="7" fill="none" d="M50 34C4 34 30 -2 50 34C70 -2 96 34 50 34V85"/><rect x="10" y="30" width="80" height="13" rx="5" fill="#a2dbcc"/>',
 '<path stroke="#ffd36d" stroke-width="8" stroke-linejoin="round" d="M50 12 63 37 91 41 71 61 76 86 50 74 24 86 29 61 9 41 37 37Z"/>'][i-5];
 return `<svg class="pal" viewBox="0 0 100 100" aria-hidden="true" stroke="none" style="stroke:none;fill:${coat}">${special||ear+'<g transform="translate(100 0) scale(-1 1)">'+ear+'</g><rect x="13" y="27" width="74" height="61" rx="31"/><path d="M27 82Q50 92 73 82" fill="none" stroke="#db5553" stroke-width="8" stroke-linecap="round"/>'}
 ${i===4?'<path fill="#fff6db" d="M50 48C22 22 4 82 50 82S78 22 50 48"/>':i<4?'<ellipse fill="#ffebd4" cx="50" cy="66" rx="14" ry="11"/>':''}
 <g class="eyes" fill="#362634"><ellipse cx="36" cy="55" rx="3.1" ry="4"/><ellipse cx="64" cy="55" rx="3.1" ry="4"/></g>
 <g fill="#ff8c89" opacity=".8"><ellipse cx="28" cy="64" rx="6" ry="3"/><ellipse cx="72" cy="64" rx="6" ry="3"/></g>
 ${i===4?'<path d="M42 62L50 58 58 62 50 68Z" fill="#ff9836"/>':'<path d="M45 63Q50 70 55 63" fill="none" stroke="#492932" stroke-width="2.5" stroke-linecap="round"/>'}
 </svg>`;
}
const phrases=['隔着屏幕也要抱抱你','今天的雪让我想起你','快乐要蹦蹦跳跳地来','好运正在敲你的门','企鹅说今天允许赖床','这一颗只留给你','拆开看看，是惊喜呀','替你许了一个愿'];
const endings=[
 ['下次见面，热可可我请。','明年还要一起看雪。','有空碰个杯，没空碰个面。','把今年的好笑故事留给跨年夜。','老地方见，带上你的新故事。','谢谢你又陪我长大了一岁。'],
 ['愿你晚归时，家里总有灯。','天冷也有人惦记你。','这一年辛苦了，今晚睡个好觉。','留一盏小灯，等你回家。','慢慢走，雪会替你收好脚印。','愿你的冬天有热汤，也有拥抱。'],
 ['想和你一起等初雪。','往后的冬天也一起过吧。','今晚的星星，我只点给你。','我许的愿望里也有你。','想把围巾分给你一半。','路灯亮了，我又想你了。'],
 ['圣诞老人说，今天你免洗碗。','烦恼已签收，正在退货。','驯鹿堵车了，祝福先到。','袜子挂大点，万一呢。','今晚的热量由圣诞老人承担。','愿你暴富，记得我住哪儿。']
];
export function phrase(i,mood,n){return i!=null&&n%3===0?phrases[i]+'。':endings[mood][n%6]}
export async function compress(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>16*1024**2)throw Error('请选择 16 MB 以内的 JPG、PNG 或 WebP');
 const bitmap=await createImageBitmap(file);
 try{
   const {width:w,height:h}=bitmap;if(w*h>42000000)throw Error('照片尺寸过大，请换一张');
   const c=document.createElement('canvas'),ctx=c.getContext('2d');
   for(const limit of [1500,1250,960,720,512]){
     const scale=Math.min(1,limit/Math.max(w,h));
     c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
     ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);
     const s=c.toDataURL('image/jpeg',limit>1000?.86:.78).split(',')[1];if(s&&s.length<=300000){
       const raw=atob(s);let p=2;
       // Canvas may add browser-specific ICC, EXIF or JFIF segments to sRGB.
       while(raw.charCodeAt(p)===255&&raw.charCodeAt(p+1)>=224&&raw.charCodeAt(p+1)<=239){
         const len=raw.charCodeAt(p+2)*256+raw.charCodeAt(p+3);if(len<2)throw Error('照片编码异常');p+=2+len;
       }
       return btoa(raw.slice(0,2)+raw.slice(p));
     }
   }
   throw Error('压缩失败，请换一张');
 }finally{bitmap.close()}
}
