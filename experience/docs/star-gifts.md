# LILZHO · 星光礼物

2026-12-13。前端提交 4582aed，GitHub Pages 来源为 redesign/christmas-memories，八个文件的 Git 对象哈希已同本地 e2f29d6 核对。回退时仅 revert 4582aed，前一版本 d28a24e。主分支未改。服务端源码 fc7a311 独立部署，保留原有数据表。回退前端不移除数据库字段，旧页面仅适合临时查看旧文字祝福。

## 使用

- 新建时可直接使用冰湖默认主题，或选择主题后保存。已有树从「我的祝福」进入装扮。主色会联动辅助色、天幕与光感，勾选可在智能搭配时锁定。恢复默认保留树名。分享前从管理与恢复单独复制主人恢复码，切勿转发。丢失本机存储且没有恢复码时不能找回。
- 朋友打开邀请链接，选择角色、照片或祝福，预览确认后发送。只有礼物照片会上传。添加照片入口的本机照片不上传，不会跟随邀请链接，也不会留到下次刷新。
- 点星芒开单份礼物。密集或位于背面的星星可从「浏览全部」按编号开启。星河有 9 个同时浏览位置，收藏赠照占用一个位置。取消收藏保留礼物。删除原礼物会一并删除照片与收藏引用。星河已满时，需先移除一张再收藏。
- 每棵树最多 240 份礼物、32 份带照片的礼物。服务总计限制 1200 份照片。每份一张 JPG、PNG 或 WebP，输入至多 16 MiB、4200 万像素。浏览器重绘为 JPEG，最长边至多 1500 像素，移除附加元数据，编码后不超过 300000 个 Base64 字符。保存压缩副本，非原文件。相片与礼物共用一行，避免孤立上传。
- 公开接口返回树名、发布参数、星星 ID 与形态。私人接口校验恢复密钥，数据库存其摘要。内容不做端到端加密。避免存放敏感信息。服务每 45 秒轮询，主人也可手动刷新。照片在本机的收藏列表依云端标记恢复。

## 实测与修正

1. 旧图边缘在浏览时缺失。新版本用完整原比例纹理作为主画面，外围颗粒使用源图颜色，运动方向参与流线计算。主图与相邻图分层，其余照片以星核展示。聚焦时连续提升分辨率。测试横、竖、方图和九张混合图。移动端为浏览器视口。
2. 旧样式清除角色填色，修正 SVG 继承后复测八个角色。浏览器附加 ICC 数据导致服务器拒收，已在上传前去掉 JPEG 附加段，再测成功。Berry 暗部压成一片，提亮针叶并降低背景杂色。分享卡使用独立 Three.js 场景，仅重绘正式树体与树名，无礼物、照片、恢复码。独立读取 PNG 的二维码数据模块，解出 85 字节邀请地址。未测实体扫码。
3. 旧手势回调引用鼠标事件。分离手势与指针路径，并在局部 SQLite 放入 155 份测试礼物，按投影坐标点选核对 ID，1366 与 390 宽均命中。相互遮挡的星芒暂隐，保留编号入口。未负载测试线上 240 份并发。
4. 本地 Worker 与内存 SQLite 测试涵盖错误图片、重复提交只存一份、访客打开被拒绝、读信、收藏、删除级联。三个浏览器上下文验证四种赠礼方式、断网重试保留预览、恢复身份、跨会话已读与收藏、锁定后搭配、主题发布。测试中模拟断网的一次 net::ERR_FAILED 属预期。
5. 实际 Pages 与云端数据库验证。独立无痕主人会话发布「银杉测试树」，普通访客通过复制的邀请进入，送出小熊、项目自带的 alpine.jpg 和一段文字。访客收到送达回执，刷新后没有私信正文。主人刷新显示 1 颗、1 未读，开信后能看到图片和文字，收藏并刷新后为 0 未读、1 张照片。保留测试树及该测试礼物。没有使用私人照片。
6. RTX 5060 Laptop 上 Chrome 自动化回归，1366×768、1920×1080、390×844 各约 2.5 秒得到 451 次动画回调，约 180.1 至 180.2 次/秒，不等于实际呈现帧率。控制台错误和失败资源均为空。拒绝摄像头、无设备、模拟媒体轨关闭、沉浸、音乐、快速反向切换、删除与 WebGL 恢复通过。未验证真实手机性能、不同物理设备、真人手势及长时间运行。未实现回赠链接。

## 维护

前端入口 index.html，依赖仓库内 Three.js 和 MediaPipe。用 HTTP 服务托管仓库根目录。在线服务只接受正式 GitHub Pages 来源。其他站点自托管时，需要同时改 gift.js 中的服务和邀请地址，以及服务端允许来源。二维码复用随现有 npm 安装的 qrcode-terminal 内 Kazuhiko Arase QRCode 实现，保留许可证和声明。以下是本版本服务端无凭据快照，供迁移时复核。D1 绑定名 DB，空库顺序执行两个迁移，已有旧库只执行第二个。

### drizzle/0000_tree.sql

~~~sql
CREATE TABLE trees (id TEXT PRIMARY KEY, secret TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE stars (tree TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE, id TEXT NOT NULL, shape INTEGER NOT NULL, sender TEXT NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(tree,id));
--> statement-breakpoint
CREATE TABLE limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX limit_expiry ON limits(expires);

~~~

### drizzle/0001_gifts.sql

~~~sql
ALTER TABLE trees ADD COLUMN design TEXT;
--> statement-breakpoint
ALTER TABLE stars ADD COLUMN face INTEGER;
--> statement-breakpoint
ALTER TABLE stars ADD COLUMN photo TEXT;
--> statement-breakpoint
ALTER TABLE stars ADD COLUMN seen INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE stars ADD COLUMN saved INTEGER NOT NULL DEFAULT 0;

~~~

### worker.mjs

~~~js
// Private content is returned only to a holder of the per-tree recovery secret.
const origin='https://lilzho222-gif.github.io';
const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const reply=(data,status=200)=>Response.json(data,{headers,status});
const fail=(message,status=400)=>reply({error:message},status);
const code=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
const clean=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s);
// Accept only browser-encoded baseline JPEGs. Disallow EXIF, comments and trailing payloads.
function jpeg(s){
 if(typeof s!=='string'||s.length>300000||!s.startsWith('/9j/')||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))return false;
 const b=atob(s),u=i=>b.charCodeAt(i),word=i=>u(i)*256+u(i+1);
 let p=2,frame=false;
 while(p<b.length-4){
   if(u(p++)!==255)return false;
   const type=u(p++),len=word(p);
   if(len<2||p+len>b.length-2)return false;
   if(type===224){if(len!==16||b.slice(p+2,p+7)!=='JFIF\0')return false}
   else if(type===192){
     if(frame||len!==17||u(p+2)!==8||!word(p+3)||!word(p+5)||Math.max(word(p+3),word(p+5))>1600)return false;
     frame=true;
   }else if(type===218){
     if(!frame||len!==12||word(b.length-2)!==65535-38)return false;
     for(let i=p+len;i<b.length-2;i++)if(u(i)===255&&u(++i)!==0)return false;
     return p+len<b.length-2;
   }else if(![219,196].includes(type))return false;
   p+=len;
 }
 return false;
}
function design(d){
 if(!d||!clean(d.name,24)||!/^#[0-9a-f]{6}$/i.test(d.tint)||typeof d.custom!=='boolean')return null;
 const o={name:d.name.trim(),tint:d.tint,custom:d.custom};
 for(const k of ['body','top','light','sky','palette']){
   if(![0,1,2].includes(d[k]))return null;
   o[k]=d[k];
 }
 return JSON.stringify(o);
}

export default {async fetch(req,{DB}){
 try{
 const url=new URL(req.url);
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
 if(req.method==='GET'&&url.pathname==='/')return Response.redirect(origin+'/christmas-tree/',302);
 if(url.pathname!='/stars')return fail('未找到',404);
 if(req.method!=='POST'||req.headers.get('origin')!==origin)return fail('请从圣诞树打开',403);
 if(+req.headers.get('content-length')>304096)return fail('内容过长',413);
 const raw=await req.text();if(raw.length>304096)return fail('内容过长',413);
 let data;try{data=JSON.parse(raw)}catch{return fail('格式错误')}
 if(!data||!code(data.tree))return fail('链接无效');
 const {op,tree,id,shape,sender,message,key}=data;
 const q=(sql,...args)=>DB.prepare(sql).bind(...args);
 const now=Date.now();
 const secret=typeof key==='string'&&/^[a-f0-9]{64}$/.test(key)?await digest(tree+key):'';
 const ip=req.headers.get('cf-connecting-ip')||'shared';
 const allow=async(group,limit,period)=>{
   const bucket=await digest(group+':'+Math.floor(now/period));
   const r=await q('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,now+period).first();
   return r.hits<=limit;
 };
 const slow=()=>fail('操作过于频繁，请稍后再试',429);
 if(!await allow('api'+ip,180,60000))return slow();
 if(Math.random()<.04)await q('DELETE FROM limits WHERE expires<?',now).run();
 if(op==='create'){
   if(!secret)return fail('恢复码无效');
   if(!await allow('create'+ip,8,3600000))return slow();
   await q('INSERT OR IGNORE INTO trees(id,secret,created) SELECT ?,?,? WHERE (SELECT count(*) FROM trees)<10000',tree,secret,now).run();
 }
 const row=await q('SELECT secret,design FROM trees WHERE id=?',tree).first();
 if(!row)return fail(op==='create'?'服务容量已满':'这棵树不存在或已删除',404);
 const owner=secret===row.secret;
 if(!owner&&!['view','send'].includes(op))return fail('需要正确的主人恢复码',403);
 if(op==='publish'){
   const value=design(data.design);if(!value)return fail('请检查主题与树名称');
   await q('UPDATE trees SET design=? WHERE id=?',value,tree).run();row.design=value;
 }
 if(op==='open'){
   const gift=await q('SELECT id,sender,message,face,photo,seen,saved FROM stars WHERE tree=? AND id=?',tree,id).first();
   return gift?reply({tree,gift}):fail('礼物已移除',404);
 }
 if(op==='read'||op==='collect'){
   if(!code(id))return fail('礼物无效');
   if(op==='read')await q('UPDATE stars SET seen=1 WHERE tree=? AND id=?',tree,id).run();
   else await q('UPDATE stars SET saved=? WHERE tree=? AND id=? AND photo IS NOT NULL',data.value===true?1:0,tree,id).run();
 }
 if(op==='destroy'){
   await q('DELETE FROM trees WHERE id=? AND secret=?',tree,secret).run();return reply({deleted:true});
 }
 if(op==='remove'){
   if(!code(id))return fail('星光无效');
   await q('DELETE FROM stars WHERE tree=? AND id=?',tree,id).run();
 }
 if(op==='send'){
   const face=data.face??null,photo=data.photo??null;
   if(!code(id)||!clean(sender,24)||(message!==''&&!clean(message,180))||![0,1,2].includes(shape)||
     (face!==null&&(!Number.isInteger(face)||face<0||face>7))||(!message&&!photo&&face===null))return fail('请检查礼物内容');
   if(photo!==null){try{if(!jpeg(photo))return fail('请重新选择照片')}catch{return fail('照片格式错误')}}
   const existing=()=>q('SELECT sender,message,shape,face,photo FROM stars WHERE tree=? AND id=?',tree,id).first();
   let stored=await existing();
   if(!stored){
     if(!await allow('send'+ip,12,600000)||!await allow('tree'+tree,48,600000))return slow();
     await q('INSERT OR IGNORE INTO stars(tree,id,shape,sender,message,created,face,photo) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM stars WHERE tree=?)<240 AND (?=0 OR ((SELECT count(*) FROM stars WHERE tree=? AND photo IS NOT NULL)<32 AND (SELECT count(*) FROM stars WHERE photo IS NOT NULL)<1200))',tree,id,shape,sender.trim(),message.trim(),now,face,photo,tree,photo?1:0,tree).run();
     stored=await existing();
   }
   if(!stored)return fail('这棵树已收满星光',409);
   if(stored.message!==message.trim()||stored.sender!==sender.trim()||stored.shape!==shape||stored.face!==face||stored.photo!==photo)return fail('该祝福已经提交',409);
 }
 const fields=owner?(data.v===2?'id,shape,created,seen,saved,photo IS NOT NULL AS image':'id,shape,sender,message,created'):'id,shape';
 const {results}=await q('SELECT '+fields+' FROM stars WHERE tree=? ORDER BY created,id',tree).all();
 return reply({tree,owner,design:row.design?JSON.parse(row.design):null,stars:results,receipt:op==='send'?id:undefined});
 }catch{return fail('暂时无法保存，请稍后重试',503)}
}};

~~~

### build.mjs

~~~js
import {mkdirSync,cpSync} from 'node:fs';
for (const dir of ['dist/.openai','dist/server'])mkdirSync(dir,{recursive:true});
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
cpSync('drizzle','dist/.openai/drizzle',{recursive:true});
cpSync('worker.mjs','dist/server/index.js');

~~~
