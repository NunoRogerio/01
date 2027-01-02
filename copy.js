// Every word, in both languages. Every number comes from facts.js (tools/story.py works them out on the real ground).
const START = 14*60+2;
const hm = m => { const t = START + Math.floor(m + 1e-6); return String(Math.floor(t/60)).padStart(2,'0') + ':' + String(t%60).padStart(2,'0'); };
const along = (a,m) => { const i = Math.max(0,Math.min(a.length-2,Math.floor(m))); return a[i] + (a[i+1]-a[i])*(m-i); };
const eyeOf = k => k === 'lick' ? D.lick : D.eyes.find(e => e.k === k);
// short words never end a line, and no paragraph leaves one word alone
const tie = s => s.replace(/(^|[\s(>])([^\s<>&]{1,2}) (?=\S)/g,'$1$2\u00a0').replace(/(^|[\s(>])([^\s<>&]{1,2}) (?=\S)/g,'$1$2\u00a0').replace(/ (\S{1,9})$/,'\u00a0$1');

function COPY(L) {
  const pt = L === 'pt', T = (en,po) => pt ? po : en, S = '\u00a0';
  const num = x => (x < 10 ? Math.round(x*10)/10 : Math.round(x)).toLocaleString(pt ? 'pt-PT' : 'en-US');
  const ha = a => pt && a < .25 ? Math.round(a*40.4686)*100+S+'m²' : pt ? num(a*.404686)+S+'ha' : num(a)+S+'acres';                           // from acres
  const m_ = x => pt ? Math.round(x/10)*10+S+'m' : (Math.round(x*3.28084/50)*50).toLocaleString('en-US')+S+'ft';
  const km = x => pt ? num(x)+S+'km' : num(x*.621371)+S+'miles';
  const pc = x => Math.round(x)+(pt ? S+'%' : '%'), b = s => `<b>${s}</b>`;
  const car = eyeOf('car'), moto = eyeOf('moto'), phone = eyeOf('phone'), plane = eyeOf('plane');
  const home = Math.min(...D.homes.map(h => h[2])), obs = Math.min(...D.obs.map(h => h[2])), now = along(D.ac,D.dec), hour = along(D.ac0,D.dec+60), edge = along(D.edge,D.dec+60)/1000;
  const warn = Math.round(D.shift-D.sensM), ahead = Math.floor(home)-Math.ceil(D.sensM), six = D.eyes.filter(e => e.k !== 'car' && e.k !== 'drone' && e.m < D.sensM).length+(D.lick.m < D.sensM ? 1 : 0);
  const N = pt ? ['zero','um','dois','três','quatro','cinco','seis'] : ['zero','one','two','three','four','five','six'];
  const see = T('See what it sees','Ver o que vê');
  const names = {lick:T('Mountain camera','Câmara da montanha'),car:T('Car','Carro'),moto:T('Rider','Motociclista'),drone:'Drone',phone:T('Phone','Telemóvel'),plane:T('Airliner','Avião'),hiker:T('Hiker','Caminhante')};
  const sect = [
    // 0
    {id:'title',h1:T('Everyone is a lookout','Todos são vigias'),p:[T('One fire in the hills above San José, in a world where every camera knows what smoke looks like.','Um fogo nos montes de San José, num mundo onde todas as câmaras sabem reconhecer fumo.')],start:T('Start','Começar')},
    // 1
    {id:'inside',h2:T('There is no app to open','Não há app para abrir'),p:[T('Lookout is a feature inside the cameras of phones, cars, drones, planes and helicopters. It checks photos and video for smoke, and shows you nothing.','O Lookout é uma função das câmaras de telemóveis, carros, drones, aviões e helicópteros. Procura fumo nas fotografias e nos vídeos, e não te mostra nada.')]},
    // 2
    {id:'start',at:T('The fire starts','O fogo começa'),h2:T('A fire starts behind Mount Hamilton','Um fogo começa atrás do Mount Hamilton'),p:[T('Dry grass and oak, a steep canyon, no phone signal. Nobody knows yet.','Erva seca e carvalhos, um vale fundo, sem rede. Ainda ninguém sabe.')]},
    // 3
    {id:'alone',h2:T('The mountain camera looks straight over it','A câmara da montanha olha por cima dele'),p:[T(`Gold is where it would see smoke within three minutes: ${b(pc(D.cov[0][3]))} of these hills.`,`Dourado é onde ela veria fumo em três minutos: ${b(pc(D.cov[0][3]))} destes montes.`)],eye:'lick',eyeT:see},
    // 4
    {id:'all',h2:T('Now every camera looks','Agora todas as câmaras olham'),p:[T(`Cars, phones, drones, planes. The same three minutes reach ${b(pc(D.cov[1][3]))}.`,`Carros, telemóveis, drones, aviões. Os mesmos três minutos chegam a ${b(pc(D.cov[1][3]))}.`)]},
    // 5
    {id:'car',at:T('In a car','Num carro'),h2:T('A car sees it first','Um carro vê primeiro'),p:[T(`The driver is watching the road. A side camera catches a wisp of smoke ${m_(car.D)} away.`,`O condutor olha para a estrada. Uma câmara lateral apanha um fio de fumo, a ${m_(car.D)}.`)],
      sent:[T('What leaves the car','O que sai do carro'),[T('The smoke, cut out','O fumo, recortado'),T(`The direction, ${car.brg}°`,`A direção, ${car.brg}°`),T('The place and the time','O lugar e a hora')]],
      after:T('The rest of the video stays in the car. So little goes that a satellite can carry it where there is no signal.','O resto do vídeo fica no carro. É tão pouco que segue por satélite onde não há rede.')},
    // 6
    {id:'rider',at:T('On a motorcycle','Numa moto'),h2:T('A second camera makes it a place','A segunda câmara faz dele um lugar'),p:[T(`One direction is only a doubt. A rider’s 360 camera, ${km(moto.D/1000)} away, gives another. Where they cross, the fire is within ${b(m_(moto.within))}.`,`Uma direção é só uma dúvida. A câmara 360 de um motociclista, a ${km(moto.D/1000)}, dá outra. Onde se cruzam, o fogo está a menos de ${b(m_(moto.within))}.`)],eye:'moto',eyeT:see},
    // 7
    {id:'center',at:T('Data center','Centro de dados'),h2:T('Everything goes to the data center','Tudo vai para o centro de dados'),
      steps:[[T('Joins','Junta'),T('Car, rider, drone and phone. One fire, not four.','Carro, moto, drone e telemóvel. Um fogo, não quatro.')],[T('Rules out','Descarta'),T('Chimney, dust, low cloud, glare.','Chaminé, pó, nuvem baixa, reflexo.')],[T('Measures','Mede'),T('Place, size, wind and slope.','Lugar, tamanho, vento e encosta.')]],
      after:T('One alarm leaves here, for the CAL FIRE dispatch center in Morgan Hill.','Sai daqui um só alarme, para o centro de despacho da CAL FIRE em Morgan Hill.')},
    // 8
    {id:'alarm',at:T('Dispatch center','Centro de despacho'),h2:T('CAL FIRE approves the alarm','A CAL FIRE aprova o alarme'),
      ask:T('At the dispatch center, a person sees this and decides. Today, that is you.','No centro de despacho, uma pessoa vê isto e decide. Hoje és tu.'),
      no:[T('Dismiss','Descartar'),T('Dismissed','Descartado'),T(`An airliner would see it next, at ${hm(plane.m)}. The story goes on.`,`Um avião seria o próximo a vê-lo, às ${hm(plane.m)}. A história segue.`)],
      yes:[T('Approve','Aprovar'),T(`Approved at ${hm(D.dec)}`,`Aprovado às ${hm(D.dec)}`),T('Now, who goes.','Agora é escolher quem vai.')],
      facts:[[T('Where','Onde'),T(`Above Isabel Creek, within ${m_(phone.within)}`,`Acima do Isabel Creek, a menos de ${m_(phone.within)}`)],[T('Size','Tamanho'),T(`${ha(now)} now, ${ha(hour)} in an hour`,`${ha(now)} agora, ${ha(hour)} daqui a uma hora`)],[T('Burning','Arde'),T(`Grass and oak on a ${D.slope}% slope`,`Erva e carvalho, numa encosta de ${D.slope}${S}%`)],[T('In the way','No caminho'),T('No homes, while this wind holds','Nenhuma casa, com este vento')]]},
    // 9
    {id:'team',at:T('Dispatch center','Centro de despacho'),h2:T('Which stations, and how many people','Que quartéis, e quantas pessoas'),p:[T(`In an hour the fire’s perimeter will be ${km(edge)}. In this ground a crew of three closes about ${(Math.round(D.rate*3.28084/100)*100).toLocaleString('en-US')}${S}ft an hour. That takes ${b(N[D.engines]+' engines')}.`,`Daqui a uma hora, o perímetro terá ${km(edge)}. Neste terreno, três pessoas fecham cerca de ${Math.round(D.rate/50)*50}${S}m por hora. São precisas ${b(N[D.engines]+' viaturas')}.`)],
      dose:T('Engines','Viaturas'),
      out:D.st.map((s,i) => { const who = (i+1)*3, t = hm(s.m), k = s.k.replace(/ /g,S); return [T(`${who} people. ${k} gets there at ${t}, the only station within half an hour.`,`${who} pessoas. ${k} chega às ${t}, o único quartel a menos de meia hora.`),T(`${who} people. ${k} comes from the east, at ${t}.`,`${who} pessoas. ${k} vem de leste e chega às ${t}.`),T(`${who} people. ${k} gets there at ${t}.`,`${who} pessoas. ${k} chega às ${t}.`),T(`${who} people. ${k} gets there at ${t}.`,`${who} pessoas. ${k} chega às ${t}.`),T(`${who} people, enough to close it. ${k} gets there at ${t}, but only if it leaves now.`,`${who} pessoas, o suficiente. ${k} está lá às ${t}, mas só se partir já.`)][i]; })},
    // 10
    {id:'plans',at:T('Dispatch center','Centro de despacho'),h2:T('Two plans for the people up there','Dois planos para quem lá está'),
      pick:[T('This wind','Este vento'),T('If it turns','Se virar')],
      plan:[[[T('Homes on the road','Casas da estrada'),T(`Evacuation warning. ${D.homes.length} buildings`,`Aviso de evacuação. ${D.homes.length} edifícios`)],[T('Observatory','Observatório'),T(`Evacuation warning. ${D.obs.length} buildings`,`Aviso de evacuação. ${D.obs.length} edifícios`)],['Highway 130',T('Open both ways','Aberta para os dois lados')]],
            [[T('Homes on the road','Casas da estrada'),T(`Evacuation order. West, by ${hm(home)}`,`Ordem: sair para oeste até às ${hm(home)}`)],[T('Observatory','Observatório'),T(`Leaves next. The fire is over ${Math.floor((obs-D.shift)/60)} hours away`,`Sai a seguir. O fogo está a mais de ${Math.floor((obs-D.shift)/60)} horas`)],[T('If the road closes','Se a estrada fechar'),T('The observatory lot, as a last resort','Estacionamento do observatório, em último recurso')]]],
      after:T('The sheriff approves both now, so nobody waits later.','O xerife aprova os dois agora, para ninguém esperar depois.')},
    // 11
    {id:'roll',at:T('On the road','Na estrada'),h2:T('Smith Creek rolls','Smith Creek arranca'),p:[T(`${km(D.km)} of mountain road. A helicopter gets there first, at ${hm(D.heli)}, so the drones nearby are told to land.`,`${km(D.km)} de estrada de montanha. Um helicóptero chega antes, às ${hm(D.heli)}, e os drones por perto recebem ordem para aterrar.`)],long:1},
    // 12
    {id:'way',at:T('On the hill','Na encosta'),h2:T('The direct way in looks good','O caminho direto parece bom'),p:[T(`${b(ha(along(D.ac,D.arr)))}, straight below the road. ${D.walk.down} minutes to walk down, ${D.walk.up} to climb back.`,`${b(ha(along(D.ac,D.arr)))}, logo abaixo da estrada. ${D.walk.down} minutos a descer, ${D.walk.up} a subir.`)]},
    // 13
    {id:'gust',at:T('On the hill','Na encosta'),h2:T('Then, far to the northeast, a gust','Então, longe a nordeste, uma rajada'),p:[T(`A sensor ${km(D.sensD/1000)} away feels the wind turn. It reaches the fire in ${b(warn+' minutes')}.`,`Um sensor a ${km(D.sensD/1000)} sente o vento virar. Chega ao fogo em ${b(warn+' minutos')}.`)]},
    // 14
    {id:'stay',at:T('On the hill','Na encosta'),h2:T('Nobody walks down','Ninguém desce'),
      lces:[['L',T('Lookouts','Vigias'),T(`${N[six][0].toUpperCase()+N[six].slice(1)} cameras, and one of their own`,`${N[six][0].toUpperCase()+N[six].slice(1)} câmaras, e um da equipa`)],['C',T('Communications','Comunicações'),T('No signal. Warnings by satellite','Sem rede. Avisos por satélite')],['E',T('Escape routes','Caminhos de fuga'),T(`Highway 130. West closes at ${hm(D.west)}`,`Highway 130. Oeste fecha às ${hm(D.west)}`)],['S',T('Safety zone','Zona de segurança'),T(`Observatory lot, ${km(5)} west`,`Estacionamento do observatório, a ${km(5)}`)]]},
    // 15
    {id:'order',at:T('On every phone nearby','Nos telemóveis da zona'),h2:T('The only time you see it','A única vez que o vês'),
      push:['Lookout',T('Evacuation order','Ordem de evacuação'),T(`Leave now on Highway 130, west. The fire could be here at ${hm(home)}.`,`Sai já pela Highway 130, para oeste. O fogo pode chegar aqui às ${hm(home)}.`)],
      p:[T(`The second plan was already approved. The phones that saw the smoke now warn everyone around it, ${b(ahead+' minutes')} ahead.`,`O segundo plano já estava aprovado. Os telemóveis que viram o fumo avisam agora quem está à volta, ${b(ahead+' minutos')} antes.`)]},
    // 16
    {id:'turn',at:T('On the hill','Na encosta'),h2:T('The wind turns','O vento vira'),p:[T(`At ${b(hm(D.walk.meet))} the fire crosses the slope the crew would have been on. At ${b(hm(home))} it reaches the first house, at ${b(hm(D.west))} the road. Nobody is there.`,`Às ${b(hm(D.walk.meet))} o fogo atravessa a encosta onde a equipa estaria. Às ${b(hm(home))} chega à primeira casa, às ${b(hm(D.west))} à estrada. Não está lá ninguém.`)],long:2},
    // 17
    {id:'cmp',h2:T(`${Math.round(D.late-D.arr)} minutes`,`${Math.round(D.late-D.arr)} minutos`),p:[T('What changes when the first engine leaves that much sooner.','O que muda quando a primeira viatura parte esse tempo antes.')],
      bars:[[T('Fire when it arrives','Fogo à chegada'),[[T('Every camera','Todas as câmaras'),along(D.ac,D.arr),ha(along(D.ac,D.arr)),1],[T('CAL FIRE’s goal','Meta da CAL FIRE'),10,ha(10),0],[T('Mountain camera alone','Só a da montanha'),along(D.ac,D.late),ha(along(D.ac,D.late)),2]]],
            [T('Time left before the first house','Tempo até à primeira casa'),[[T('Every camera','Todas as câmaras'),home-D.arr,Math.floor(home-D.arr)+S+'min',1],[T('Mountain camera alone','Só a da montanha'),home-D.late,Math.round(home-D.late)+S+'min',2]]]]},
    // 18
    {id:'end',tall:1,h2:T('The warning that matters is the one that gets people out of the way','O aviso que conta é o que tira pessoas do caminho'),
      p:[T('Finding the fire is only the start. What counts is who learns of it, how soon, and what they can do next.','Encontrar o fogo é só o começo. O que conta é quem fica a saber, quão cedo, e o que pode fazer a seguir.')],
      play:T('Explore the fire','Explorar o fogo'),again:T('From the start','Do início'),
      chain:[T('From camera to crew','Da câmara à equipa'),[
        [hm(car.m),T('Camera','Câmara'),T('Spots smoke. Sends a direction, not the video.','Vê fumo. Envia a direção, não o vídeo.')],
        [hm(phone.m),T('Data center','Centro de dados'),T('Turns four detections into one alarm.','Faz de quatro deteções um alarme.')],
        [hm(D.dec),T('Dispatch center','Centro de despacho'),T('CAL FIRE approves it, with the stations and both plans at hand.','A CAL FIRE aprova, já com os quartéis e os dois planos à frente.')],
        [hm(D.dec+1),T('Stations','Quartéis'),T('Five engines and a helicopter leave together.','Cinco viaturas e um helicóptero partem juntos.')],
        [hm(D.sensM),T('Crew','Equipa'),T(`Learns of the wind ${warn} minutes ahead. Nobody walks down.`,`Sabe do vento ${warn} minutos antes. Ninguém desce.`)],
        [hm(Math.ceil(D.sensM)),T('People nearby','População'),T('Get one clear order: when, and which way.','Recebe uma ordem clara: quando, e por onde.')]]],
      lists:[[T('True today','Já existe'),[
          [T('The ground','O terreno'),T('Real elevation, vegetation, roads, buildings and fire stations. What each camera sees is worked out on it.','Relevo, vegetação, estradas, edifícios e quartéis reais. O que cada câmara vê é calculado sobre eles.')],
          [T('The cameras','As câmaras'),T('More than 1,300 watch California for smoke. They beat the 911 call in over half the fires they found.','Mais de 1300 procuram fumo na Califórnia. Em mais de metade dos fogos que encontraram, chegaram antes da chamada 911.')],
          [T('The drones','Os drones'),T('Firefighting aircraft stop when a private drone is near.','Os meios aéreos param quando há um drone particular por perto.')],
          ['LCES',T('Every wildland crew works by it. It asks for a human lookout: this adds eyes and never replaces one.','É a regra das equipas florestais. Pede um vigia humano: isto soma olhos, nunca o substitui.')]]],
        [T('Imagined','Imaginado'),[
          [T('The network','A rede'),T('No car, phone or plane shares smoke like this yet.','Nenhum carro, telemóvel ou avião partilha fumo assim, por agora.')],
          ['CAL FIRE',T('Approves the alarm in this story. It took no part in making it.','Aprova o alarme nesta história, mas não participou nela.')],
          [T('The fire','O fogo'),T('It never happened. In 2020 a real one did reach the observatory.','Nunca aconteceu. Em 2020, um verdadeiro chegou mesmo ao observatório.')]]],
        [T('Assumed','Assumido'),[
          [T('Smoke','Fumo'),T(`Climbs ${m_(20)} a minute. Faster smoke helps the mountain camera most.`,`Sobe ${m_(20)} por minuto. Se subir mais depressa, quem mais ganha é a câmara da montanha.`)],
          [T('One camera','Uma câmara'),T('Only the Mount Hamilton site is modelled. Others nearby, or a 911 call, could come sooner.','Só o ponto do Mount Hamilton está no modelo. Outras por perto, ou uma chamada 911, podiam chegar antes.')],
          [T('Spread','Propagação'),T('A simple model of wind, slope and vegetation, with nobody fighting the fire. Not a forecast.','Um modelo simples de vento, encosta e vegetação, sem ninguém a combater. Não é uma previsão.')],
          [T('Who goes','Quem vai'),T(`One engine per station, three people each, ${'25'+S+'mph'} on mountain roads. The helicopter lifts off in five minutes.`,`Uma viatura por quartel, três pessoas em cada, 40${S}km/h na montanha. O helicóptero descola em cinco minutos.`)],
          [T('Satellites','Satélites'),T('They carry messages here. The ones that see heat pass too rarely for these first minutes.','Aqui levam mensagens. Os que veem calor passam poucas vezes para estes primeiros minutos.')]]],
        [T('To ask a firefighter','Para perguntar a um bombeiro'),[
          [T('What would have made you walk down anyway?','O que te faria descer na mesma?'),''],
          [T('What is missing from that first alarm?','O que falta naquele primeiro alarme?'),''],
          [T('How many false alarms a day before you stop looking?','Quantos falsos alarmes por dia, até deixares de olhar?'),'']]]],
      src:T('Terrain: USGS, AWS Terrain Tiles. Vegetation: © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Roads, buildings and stations: © OpenStreetMap contributors, OpenFreeMap. ','Terreno: USGS, AWS Terrain Tiles. Vegetação: © ESA WorldCover project 2021, contém dados Copernicus Sentinel modificados (2021), processados pelo consórcio ESA WorldCover. Estradas, edifícios e quartéis: © OpenStreetMap contributors, OpenFreeMap. ')
        + [['https://www.fire.ca.gov/our-impact/achievements/technological-innovation-and-workforce-expansion',T('Cameras','Câmaras')],['https://www.nwcg.gov/page/engines',T('Crew rates','Ritmo das equipas')],['https://www.nwcg.gov/6mfs/day-in-history/lces-june-26-1990','LCES'],['https://www.news.caloes.ca.gov/evacuation-warnings-vs-evacuation-orders/',T('Evacuation terms','Termos de evacuação')],['https://escape.nist.gov/evacuation4',T('Last-resort refuge','Refúgio de último recurso')],['https://www.fs.usda.gov/about-agency/features/busy-airspace',T('Drones','Drones')],['https://news.ucsc.edu/2020/08/mt-hamilton-fire/',T('2020 fire','Fogo de 2020')]].map(([u,t]) => `<a href="${u}">${t}</a>`).join('. ')+'.'}
  ];
  return {names,ha,m_,km,sect,
    lang:pt ? 'EN' : 'PT',langA:T('Mudar para português','Switch to English'),close:T('Close','Fechar'),flat:T('This device cannot draw the map, so the story goes on in words.','Este dispositivo não consegue desenhar o mapa. A história segue em palavras.'),time:T('Time','Hora'),
    eye:(k,o) => [k === 'lick' ? T('Mountain camera: nothing','Câmara da montanha: nada') : names[k]+', '+km(o.D/1000),k === 'lick' ? T('The ridge hides the smoke until '+hm(o.m),'A serra esconde o fumo até às '+hm(o.m)) : T('Sees the smoke at '+hm(o.m),'Vê o fumo às '+hm(o.m))],
    lab:{engine:T('Engine','Viatura'),heli:T('Helicopter','Helicóptero'),wind:T('Wind sensor','Sensor de vento'),fire:T('Fire','Fogo'),home:T('First house','Primeira casa'),homes:T('Homes','Casas'),obs:T('Observatory','Observatório'),crew:T('Crew would be here','A equipa estaria aqui'),way:T('Direct way in','Caminho direto'),soon:warn+S+'min',smoke:T('Smoke','Fumo'),
      no:[T('Chimney','Chaminé'),T('Dust','Pó'),T('Low cloud','Nuvem baixa'),T('Glare','Reflexo')]}};
}
