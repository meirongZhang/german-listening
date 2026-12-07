// Common words for immediate lookups, including when offline.
// Columns: headword | Chinese meaning | article | plural.
export const commonGermanWords = new Map(`
Apfel|苹果|der|Äpfel
Arbeit|工作|die|Arbeiten
Arzt|医生|der|Ärzte
Ärztin|女医生|die|Ärztinnen
Auto|汽车|das|Autos
Baby|宝宝|das|Babys
Brot|面包|das|Brote
Brötchen|小面包|das|Brötchen
Bratwurst|烤香肠、煎香肠|die|Bratwürste
Bus|公交车|der|Busse
Butter|黄油|die
Buch|书|das|Bücher
Ei|鸡蛋|das|Eier
Essen|饭菜、食物|das
Familie|家庭|die|Familien
Fenster|窗户|das|Fenster
Flug|航班、飞行|der|Flüge
Foto|照片|das|Fotos
Frage|问题|die|Fragen
Freude|喜悦、乐趣|die|Freuden
Freund|朋友、男朋友|der|Freunde
Freundin|朋友、女朋友|die|Freundinnen
Geld|钱|das|Gelder
Geschenk|礼物|das|Geschenke
Getränk|饮料|das|Getränke
Glas|玻璃杯、玻璃|das|Gläser
Hand|手|die|Hände
Handy|手机|das|Handys
Haus|房子|das|Häuser
Haustür|房子的入口门|die|Haustüren
Hemd|衬衫|das|Hemden
Hotel|酒店|das|Hotels
Hund|狗|der|Hunde
Jacke|外套|die|Jacken
Junge|男孩|der|Jungen
Kaffee|咖啡|der|Kaffees
Karte|卡片、地图、票|die|Karten
Kartoffel|土豆|die|Kartoffeln
Käse|奶酪|der
Kind|孩子|das|Kinder
Kindergarten|幼儿园|der|Kindergärten
Kinderwagen|婴儿推车|der|Kinderwagen
Kita|日托机构、托儿所|die|Kitas
Küche|厨房|die|Küchen
Kuchen|蛋糕|der|Kuchen
Kühlschrank|冰箱|der|Kühlschränke
Lampe|灯|die|Lampen
Laden|商店|der|Läden
Mädchen|女孩|das|Mädchen
Mantel|大衣|der|Mäntel
Markt|市场、集市|der|Märkte
Milch|牛奶|die
Miete|房租|die|Mieten
Morgen|早晨|der|Morgen
Mutter|母亲|die|Mütter
Mütze|帽子|die|Mützen
Name|名字|der|Namen
Obst|水果|das
Regen|雨|der
Rucksack|双肩背包|der|Rucksäcke
Saft|果汁、汁液|der|Säfte
Schal|围巾|der|Schals
Schlafzimmer|卧室|das|Schlafzimmer
Schlüssel|钥匙|der|Schlüssel
Schrank|柜子|der|Schränke
Schuh|鞋|der|Schuhe
Schule|学校|die|Schulen
Spülmaschine|洗碗机|die|Spülmaschinen
Stadt|城市|die|Städte
Straße|街道|die|Straßen
Straßenbahn|有轨电车|die|Straßenbahnen
Stuhl|椅子|der|Stühle
Tag|天、白天|der|Tage
Tasche|包、口袋|die|Taschen
Tee|茶|der|Tees
Termin|约定的时间、预约|der|Termine
Tisch|桌子|der|Tische
Tochter|女儿|die|Töchter
Tür|门|die|Türen
Uhr|钟、表|die|Uhren
Vater|父亲|der|Väter
Waschmaschine|洗衣机|die|Waschmaschinen
Wasser|水|das
Weihnachtsmarkt|圣诞集市|der|Weihnachtsmärkte
Woche|周|die|Wochen
Wohnung|住房、公寓|die|Wohnungen
Wort|词|das|Wörter、Worte
Wurst|香肠|die|Würste
Zahn|牙齿|der|Zähne
Zahnarzt|牙医|der|Zahnärzte
Zahnfleisch|牙龈|das
Zeit|时间|die|Zeiten
Zimmer|房间|das|Zimmer
Zug|火车|der|Züge
arbeiten|工作、上班
bleiben|留下、待着
brauchen|需要
bringen|带来、送来
dürfen|可以、被允许
einkaufen|购物、买东西
essen|吃
fahren|乘车、驾驶
finden|找到、觉得
fragen|问
freuen|高兴
geben|给
gehen|去、走
gewinnen|赢、赢得、获得
haben|有
heute|今天
hören|听
immer|总是
kaufen|买
kommen|来
können|能、会
lernen|学习
lesen|读
machen|做
möchten|想要
morgen|明天
müssen|必须、得
nehmen|拿、取
regnen|下雨
sagen|说
schlafen|睡觉
sehen|看见
sein|是、在
spielen|玩
sprechen|说、交谈
trinken|喝
warten|等
waschen|洗
wohnen|居住
wollen|想要
`.trim().split('\n').map(line=>{
 const [de,zh,article='',plural='']=line.split('|');
 return [de,{de,zh,article,plural}];
}));

// Verb forms used for frequent A1 entries without a network lookup.
export const commonGermanVerbs = new Map(`
abholen|holt ab|holte ab|abgeholt|haben
anfangen|fängt an|fing an|angefangen|haben
ankommen|kommt an|kam an|angekommen|sein
anrufen|ruft an|rief an|angerufen|haben
antworten|antwortet|antwortete|geantwortet|haben
arbeiten|arbeitet|arbeitete|gearbeitet|haben
aufstehen|steht auf|stand auf|aufgestanden|sein
aufmachen|macht auf|machte auf|aufgemacht|haben
ausziehen|zieht aus|zog aus|ausgezogen|haben / sein
backen|backt / bäckt|backte / buk|gebacken|haben
bekommen|bekommt|bekam|bekommen|haben
bezahlen|bezahlt|bezahlte|bezahlt|haben
bleiben|bleibt|blieb|geblieben|sein
brauchen|braucht|brauchte|gebraucht|haben
bringen|bringt|brachte|gebracht|haben
denken|denkt|dachte|gedacht|haben
dürfen|darf|durfte|gedurft|haben
einkaufen|kauft ein|kaufte ein|eingekauft|haben
einschlafen|schläft ein|schlief ein|eingeschlafen|sein
essen|isst|aß|gegessen|haben
fahren|fährt|fuhr|gefahren|haben / sein
finden|findet|fand|gefunden|haben
fragen|fragt|fragte|gefragt|haben
freuen|freut|freute|gefreut|haben
geben|gibt|gab|gegeben|haben
gehen|geht|ging|gegangen|sein
gewinnen|gewinnt|gewann|gewonnen|haben
haben|hat|hatte|gehabt|haben
heißen|heißt|hieß|geheißen|haben
helfen|hilft|half|geholfen|haben
holen|holt|holte|geholt|haben
hören|hört|hörte|gehört|haben
kaufen|kauft|kaufte|gekauft|haben
kommen|kommt|kam|gekommen|sein
können|kann|konnte|gekonnt|haben
lassen|lässt|ließ|gelassen|haben
laufen|läuft|lief|gelaufen|sein
lernen|lernt|lernte|gelernt|haben
lesen|liest|las|gelesen|haben
liegen|liegt|lag|gelegen|haben / sein
machen|macht|machte|gemacht|haben
mitbringen|bringt mit|brachte mit|mitgebracht|haben
mitkommen|kommt mit|kam mit|mitgekommen|sein
mögen|mag|mochte|gemocht|haben
müssen|muss|musste|gemusst|haben
nehmen|nimmt|nahm|genommen|haben
öffnen|öffnet|öffnete|geöffnet|haben
packen|packt|packte|gepackt|haben
regnen|regnet|regnete|geregnet|haben
sagen|sagt|sagte|gesagt|haben
schlafen|schläft|schlief|geschlafen|haben
schließen|schließt|schloss|geschlossen|haben
schreiben|schreibt|schrieb|geschrieben|haben
sehen|sieht|sah|gesehen|haben
sein|ist|war|gewesen|sein
sitzen|sitzt|saß|gesessen|haben / sein
sollen|soll|sollte|gesollt|haben
spielen|spielt|spielte|gespielt|haben
sprechen|spricht|sprach|gesprochen|haben
stehen|steht|stand|gestanden|haben / sein
tragen|trägt|trug|getragen|haben
treffen|trifft|traf|getroffen|haben
trinken|trinkt|trank|getrunken|haben
tun|tut|tat|getan|haben
vergessen|vergisst|vergaß|vergessen|haben
verstehen|versteht|verstand|verstanden|haben
warten|wartet|wartete|gewartet|haben
waschen|wäscht|wusch|gewaschen|haben
wechseln|wechselt|wechselte|gewechselt|haben / sein
werden|wird|wurde|geworden|sein
wissen|weiß|wusste|gewusst|haben
wohnen|wohnt|wohnte|gewohnt|haben
wollen|will|wollte|gewollt|haben
zeigen|zeigt|zeigte|gezeigt|haben
`.trim().split('\n').map(line=>{
 const [inf,present,preterite,participle,aux]=line.split('|');
 return [inf,{inf,present,preterite,participle,aux}];
}));

// Short original bilingual examples: present, simple past, and perfect.
export const commonVerbExamples = new Map(`
gehen~Er geht in die Küche. | 他走进厨房。~Er ging nach Hause. | 他回家了。~Er ist zum Arzt gegangen. | 他去看医生了。
gewinnen~Sie gewinnt das Spiel. | 她赢了这场比赛。~Er gewann gestern einen Preis. | 他昨天得了一个奖。~Wir haben das Spiel gewonnen. | 我们赢了这场比赛。
essen~Sie isst ein Brot. | 她在吃面包。~Sie aß einen Apfel. | 她吃了一个苹果。~Sie hat schon gegessen. | 她已经吃过了。
trinken~Er trinkt Wasser. | 他在喝水。~Er trank einen Tee. | 他喝了一杯茶。~Er hat Milch getrunken. | 他喝过牛奶了。
sehen~Sie sieht den Bus. | 她看见公交车了。~Sie sah ihre Freundin. | 她看见了她的朋友。~Sie hat Papa gesehen. | 她看见爸爸了。
fahren~Papa fährt zur Arbeit. | 爸爸去上班。~Papa fuhr nach Berlin. | 爸爸去了柏林。~Papa ist mit dem Bus gefahren. | 爸爸坐了公交车。
kommen~Mama kommt gleich. | 妈妈马上就来。~Mama kam am Abend. | 妈妈晚上来了。~Mama ist schon gekommen. | 妈妈已经来了。
aufstehen~Er steht um sieben auf. | 他七点起床。~Er stand früh auf. | 他起得很早。~Er ist gerade aufgestanden. | 他刚起床。
schlafen~Das Baby schläft schon. | 宝宝已经睡了。~Das Baby schlief lange. | 宝宝睡了很久。~Das Baby hat gut geschlafen. | 宝宝睡得很好。
einschlafen~Das Baby schläft gleich ein. | 宝宝马上就睡着了。~Das Baby schlief schnell ein. | 宝宝很快就睡着了。~Das Baby ist gerade eingeschlafen. | 宝宝刚睡着。
lesen~Sie liest ein Buch. | 她在读书。~Sie las die Nachricht. | 她读了那条消息。~Sie hat das Buch gelesen. | 她读过那本书了。
schreiben~Er schreibt eine Nachricht. | 他在写一条消息。~Er schrieb mir gestern. | 他昨天给我写了消息。~Er hat mir geschrieben. | 他给我写了消息。
sprechen~Er spricht mit seiner Mutter. | 他在跟妈妈说话。~Er sprach leise. | 他说话声音很轻。~Er hat mit der Lehrerin gesprochen. | 他和女老师谈过了。
lernen~Sie lernt heute Deutsch. | 她今天学德语。~Sie lernte am Abend. | 她晚上学习了。~Sie hat viel gelernt. | 她学到了很多。
kaufen~Papa kauft Brot. | 爸爸买面包。~Papa kaufte Milch. | 爸爸买了牛奶。~Papa hat Käse gekauft. | 爸爸买了奶酪。
einkaufen~Sie kauft heute ein. | 她今天去买东西。~Sie kaufte am Samstag ein. | 她周六去买东西了。~Sie hat schon eingekauft. | 她已经买好东西了。
anrufen~Sie ruft ihre Mutter an. | 她给妈妈打电话。~Sie rief gestern an. | 她昨天打过电话。~Sie hat mich angerufen. | 她给我打了电话。
abholen~Er holt das Kind ab. | 他去接孩子。~Er holte das Kind früh ab. | 他很早就去接了孩子。~Er hat das Kind abgeholt. | 他已经接了孩子。
arbeiten~Mama arbeitet heute. | 妈妈今天上班。~Mama arbeitete gestern. | 妈妈昨天上班了。~Mama hat heute gearbeitet. | 妈妈今天上班了。
bleiben~Sie bleibt heute zu Hause. | 她今天待在家。~Sie blieb im Hotel. | 她留在酒店了。~Sie ist zu Hause geblieben. | 她待在家里了。
machen~Er macht das Frühstück. | 他在准备早餐。~Er machte eine Pause. | 他休息了一会儿。~Er hat das Essen gemacht. | 他把饭做好了。
waschen~Sie wäscht sich die Hände. | 她在洗手。~Sie wusch das Obst. | 她洗了水果。~Sie hat die Wäsche gewaschen. | 她洗过衣服了。
bringen~Er bringt mir Wasser. | 他给我拿水。~Er brachte das Kind zur Kita. | 他送孩子去了幼儿园。~Er hat mir Tee gebracht. | 他给我拿了茶。
geben~Sie gibt dem Baby Milch. | 她给宝宝喂奶。~Sie gab mir den Schlüssel. | 她把钥匙给了我。~Sie hat mir ihre Nummer gegeben. | 她把号码给了我。
nehmen~Er nimmt den Bus. | 他坐公交车。~Er nahm seine Tasche. | 他拿起了自己的包。~Er hat den Bus genommen. | 他坐了公交车。
helfen~Sie hilft ihrem Kind. | 她在帮孩子。~Sie half mir gestern. | 她昨天帮了我。~Sie hat mir geholfen. | 她帮过我。
finden~Mama findet den Schlüssel. | 妈妈找到了钥匙。~Mama fand ihre Tasche. | 妈妈找到了她的包。~Mama hat das Handy gefunden. | 妈妈找到手机了。
fragen~Das Kind fragt nach Papa. | 孩子在问爸爸在哪儿。~Das Kind fragte nach Mama. | 孩子问妈妈在哪儿。~Das Kind hat mich gefragt. | 孩子问过我了。
sagen~Er sagt immer Hallo. | 他总是打招呼。~Er sagte nichts. | 他什么也没说。~Er hat das nicht gesagt. | 他没说那句话。
sein~Sie ist heute zu Hause. | 她今天在家。~Sie war gestern im Kino. | 她昨天在电影院。~Sie ist schon einmal hier gewesen. | 她以前来过这里。
haben~Papa hat heute frei. | 爸爸今天休息。~Papa hatte gestern keine Zeit. | 爸爸昨天没空。~Papa hat gestern frei gehabt. | 爸爸昨天休息了。
spielen~Die Kinder spielen im Garten. | 孩子们在花园里玩。~Er spielte mit seinem Bruder. | 他和兄弟一起玩了。~Er hat mit seinem Bruder gespielt. | 他和兄弟一起玩过了。
hören~Sie hört gern Musik. | 她喜欢听音乐。~Sie hörte ein Geräusch. | 她听到了一点声音。~Sie hat das Baby gehört. | 她听到了宝宝的声音。
warten~Er wartet auf den Bus. | 他在等公交车。~Er wartete vor der Schule. | 他在学校门口等了。~Er hat lange gewartet. | 他等了很久。
bezahlen~Sie bezahlt mit Karte. | 她刷卡付款。~Sie bezahlte bar. | 她用现金付了款。~Sie hat die Rechnung bezahlt. | 她已经付了账。
`.trim().split('\n').map(line=>{
 const [word,...examples]=line.split('~');
 return [word,examples.join('\n')];
}));

// A1 grammar entries available immediately, including with no connection.
const commonGrammarEntries = new Map();
const commonAdjectiveForms = new Map();
for (const line of `
alt|老的、旧的|älter|am ältesten|jung
arm|穷的|ärmer|am ärmsten|reich
bequem|舒服的、方便的|bequemer|am bequemsten|unbequem
billig|便宜的|billiger|am billigsten|teuer
breit|宽的|breiter|am breitesten|schmal
dick|厚的、胖的|dicker|am dicksten|dünn
dunkel|暗的、深色的|dunkler|am dunkelsten|hell|dunkl
dünn|薄的、瘦的|dünner|am dünnsten|dick
einfach|简单的|einfacher|am einfachsten|schwierig
eng|紧的、窄的|enger|am engsten|weit
frisch|新鲜的|frischer|am frischesten|
freundlich|友好的|freundlicher|am freundlichsten|unfreundlich
früh|早的|früher|am frühesten|spät
groß|大的、高的|größer|am größten|klein
günstig|实惠的、有利的|günstiger|am günstigsten|ungünstig
gut|好的|besser|am besten|schlecht
heiß|烫的、热的|heißer|am heißesten|kalt
hell|明亮的、浅色的|heller|am hellsten|dunkel
hoch|高的|höher|am höchsten|niedrig|hoh
jung|年轻的|jünger|am jüngsten|alt
kalt|冷的、凉的|kälter|am kältesten|warm
klein|小的、矮的|kleiner|am kleinsten|groß
kurz|短的|kürzer|am kürzesten|lang
lang|长的|länger|am längsten|kurz
langsam|慢的|langsamer|am langsamsten|schnell
laut|响的、大声的|lauter|am lautesten|leise
lecker|好吃的|leckerer|am leckersten|
leicht|轻的、容易的|leichter|am leichtesten|schwer
leise|轻声的、声音小的|leiser|am leisesten|laut|leis
müde|累的、困的|müder|am müdesten|wach|müd
nah|近的|näher|am nächsten|weit
neu|新的|neuer|am neuesten|alt
niedrig|低的|niedriger|am niedrigsten|hoch
reich|富有的|reicher|am reichsten|arm
ruhig|安静的|ruhiger|am ruhigsten|laut
schlecht|坏的、差的|schlechter|am schlechtesten|gut
schnell|快的|schneller|am schnellsten|langsam
schön|漂亮的、美好的|schöner|am schönsten|hässlich
schwer|重的、难的|schwerer|am schwersten|leicht
schwierig|困难的|schwieriger|am schwierigsten|einfach
spät|晚的|später|am spätesten|früh
stark|强的|stärker|am stärksten|schwach
teuer|贵的|teurer|am teuersten|billig|teur
traurig|伤心的|trauriger|am traurigsten|fröhlich
warm|温暖的|wärmer|am wärmsten|kalt
weich|软的|weicher|am weichsten|hart
weit|远的、宽的|weiter|am weitesten|nah
wichtig|重要的|wichtiger|am wichtigsten|unwichtig
`.trim().split('\n')) {
 const [de,zh,comparative,superlative,antonym,stem=de]=line.split('|');
 commonGrammarEntries.set(de,{de,zh,pos:'形容词',comparative,superlative,antonym});
 for (const form of [comparative,...['e','en','er','es','em'].map(ending=>stem+ending)]) {
  if(!commonAdjectiveForms.has(form))commonAdjectiveForms.set(form,de);
  else if(commonAdjectiveForms.get(form)!==de)commonAdjectiveForms.set(form,'');
 }
}
for (const line of `
ab|从……起|Dativ 常见|ab dem Montag
an|在……旁、在……上|Dativ（位置）或 Akkusativ（方向）|am Fenster / ans Fenster
auf|在……上、到……上|Dativ（位置）或 Akkusativ（方向）|auf dem Tisch / auf den Tisch
aus|从……出来、来自、由……制成|Dativ|aus der Küche
außer|除了|Dativ|außer meinem Bruder
bei|在……处、在……旁|Dativ|beim Arzt
bis|直到|常无冠词；bis zu + Dativ|bis nächsten Montag / bis zum Bahnhof
durch|穿过、通过|Akkusativ|durch den Park
entlang|沿着|名词后多用 Akkusativ；放在前面多用 Genitiv|den Fluss entlang
für|给、为了|Akkusativ|für meine Tochter
gegen|反对、朝……、大约|Akkusativ|gegen die Wand / gegen acht Uhr
gegenüber|在……对面|Dativ|gegenüber der Schule
hinter|在……后面、到……后面|Dativ（位置）或 Akkusativ（方向）|hinter dem Haus / hinter das Haus
in|在……里、到……里|Dativ（位置）或 Akkusativ（方向）|in der Küche / in die Küche
mit|和……一起、用……|Dativ|mit dem Bus
nach|在……后、去……|Dativ|nach dem Essen / nach Berlin
neben|在……旁边、到……旁边|Dativ（位置）或 Akkusativ（方向）|neben dem Bett / neben das Bett
ohne|没有、不带|Akkusativ|ohne meinen Schlüssel
seit|自从、至今已有|Dativ|seit einem Jahr
statt|代替、而不是|通常 Genitiv|statt eines Autos
trotz|尽管|通常 Genitiv|trotz des Regens
über|在……上方、越过、关于|Dativ 或 Akkusativ；谈论对象通常 Akkusativ|über dem Tisch / über den Tisch
um|围绕、在（几点）|Akkusativ|um den Tisch / um sieben Uhr
unter|在……下面、到……下面|Dativ（位置）或 Akkusativ（方向）|unter dem Tisch / unter den Tisch
von|从……、来自……、……的|Dativ|von der Arbeit
vor|在……前、在……之前|Dativ 或 Akkusativ；时间用 Dativ|vor dem Haus / vor das Haus
während|在……期间|通常 Genitiv|während des Urlaubs
wegen|因为|标准语通常 Genitiv；口语也常见 Dativ|wegen des Regens
zu|去、到……处|Dativ|zum Arzt / zur Schule
zwischen|在……之间、到……之间|Dativ（位置）或 Akkusativ（方向）|zwischen den Stühlen / zwischen die Stühle
`.trim().split('\n')) {
 const [de,zh,prepCase,prepPattern]=line.split('|');
 commonGrammarEntries.set(de,{de,zh,pos:'介词',prepCase,prepPattern});
}
export function commonGrammarWord(word){
 const exact=commonGrammarEntries.get(word);
 if(exact)return exact;
 const lemma=commonAdjectiveForms.get(word);
 return lemma?commonGrammarEntries.get(lemma):null;
}


// Index unambiguous inflected forms of the built-in verbs.
const commonInflectedVerbs = new Map();
for (const [lemma,entry] of commonGermanVerbs) {
 for (const line of [entry.present,entry.preterite,entry.participle]) {
  for (const form of line.split(' / ').filter(Boolean)) {
   if(!commonInflectedVerbs.has(form))commonInflectedVerbs.set(form,lemma);
   else if(commonInflectedVerbs.get(form)!==lemma)commonInflectedVerbs.set(form,'');
  }
 }
}
export function commonVerbWord(word){
 const original=commonGermanVerbs.get(word);
 if(original)return original;
 const lemma=commonInflectedVerbs.get(word);
 return lemma?commonGermanVerbs.get(lemma):null;
}
