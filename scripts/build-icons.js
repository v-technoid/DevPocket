/* Rebuilds js/core/icons.js from the lucide-static npm package.
   Usage: npm i lucide-static && node scripts/build-icons.js node_modules js/core/icons.js */
const fs=require('fs'),path=require('path');
const dir=process.argv[2]+'/lucide-static/icons/';
const want={
 // categories
 'cat-format':'braces','cat-encode':'binary','cat-generate':'sparkles','cat-time':'clock-3','cat-text':'type','cat-design':'palette','cat-network':'network','cat-reference':'book-open',
 // tools
 json:'braces',yaml:'list-tree',csv:'sheet',ts:'file-code-2',xml:'code-xml',sql:'database',jsx:'atom',env:'file-key',
 base64:'binary',url:'link',entities:'ampersand',jwt:'key-round',escape:'quote',img64:'image',
 uuid:'fingerprint',password:'key-square',hash:'hash',lorem:'pilcrow',fake:'users',qr:'qr-code',placeholder:'image-plus',gitignore:'file-x-2',
 timestamp:'timer',timezone:'globe',cron:'calendar-clock',datediff:'calendar-range',
 diff:'git-compare',regex:'regex',case:'case-sensitive',counter:'whole-word',lines:'arrow-down-a-z',markdown:'heading',unicode:'scan-eye',slug:'link-2',
 color:'pipette',contrast:'contrast',gradient:'blend',shadow:'layers',pxrem:'ruler',aspect:'ratio',
 http:'server',cidr:'network',chmod:'shield-check',ua:'monitor-smartphone',base:'calculator',semver:'tag',bytes:'hard-drive',
 git:'git-branch',docker:'container',linux:'terminal',keycode:'keyboard',
 // v2.1 additions
 'cat-security':'shield-half',
 html:'code',css:'paintbrush',jsonpath:'route',jsonschema:'file-check',jsondiff:'diff',querystring:'list-filter',mdtable:'table',curl:'square-terminal',
 hex:'hexagon',bintext:'grid-3x3',uniesc:'languages',rot13:'rotate-cw',morse:'radio',punycode:'earth',
 encrypt:'lock',keypair:'key',jwtsign:'stamp',totp:'smartphone',pwcheck:'shield-alert',csp:'file-lock',apikey:'ticket',
 random:'dices',mockjson:'file-json',favicon:'app-window',commit:'git-commit-horizontal',license:'scale',codeshot:'camera',
 duration:'hourglass',dateformat:'calendar-days',focus:'alarm-clock',
 findreplace:'replace',wrap:'wrap-text',scratchpad:'notebook-pen',listcompare:'list-checks',numwords:'spell-check',
 svg:'pen-tool',palettegen:'swatch-book',easing:'spline',clamp:'move-horizontal',radius:'squircle',
 ipv6:'router',headers:'file-text',mime:'file-type',ports:'plug',
 kubectl:'ship-wheel',vim:'file-pen',sqlref:'database-zap',npm:'package',ascii:'table-2',
 pause:'pause',reset:'rotate-ccw',plus:'plus',minus:'minus',download:'download',
 // ui
 search:'search',copy:'copy',check:'check',sun:'sun',moon:'moon',pin:'pin',history:'history',x:'x',menu:'menu','arrow-right':'arrow-right',command:'command',wifi:'wifi','wifi-off':'wifi-off',shield:'shield-check',upload:'upload',chevron:'chevron-down',swap:'arrow-left-right',play:'play',refresh:'refresh-cw',home:'house',help:'circle-help',zap:'zap',trash:'trash-2',paste:'clipboard-paste',lock:'lock',cpu:'cpu',offline:'cloud-off',grid:'layout-grid',external:'external-link'
};
let out='/* Generated from lucide-static 0.460.0 (ISC License, lucide.dev). Only the icons DevPocket uses. */\n(function(){\nconst I={\n';
const miss=[];
for(const [k,n] of Object.entries(want)){
  const f=dir+n+'.svg'; if(!fs.existsSync(f)){miss.push(n);continue;}
  let s=fs.readFileSync(f,'utf8'); s=s.replace(/<!--[\s\S]*?-->/g,'');
  const inner=s.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/\s*\n\s*/g,'').trim();
  out+=`${JSON.stringify(k)}:${JSON.stringify(inner)},\n`;
}
out+='};\nDP.icon=function(name,cls){const p=I[name]||I.zap;return \'<svg class="ic\'+(cls?" "+cls:"")+\'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\'+p+"</svg>";};\nDP.hasIcon=n=>!!I[n];\n})();\n';
if(miss.length){console.log('MISSING',miss.join(','));}
fs.writeFileSync(process.argv[3],out);console.log('ok',Object.keys(want).length);
