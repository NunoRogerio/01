// Every number comes from data.js (tools/export.py works them out on the real terrain).
const START = 14*60+2;
const hm = m => { const t = START + Math.floor(m + 1e-6); return String(Math.floor(t/60)).padStart(2,'0') + ':' + String(t%60).padStart(2,'0'); };
const area = m => { const a = D.ac, i = Math.max(0,Math.min(124,Math.floor(m))); return a[i] + (a[i+1]-a[i])*(m-i); };
const wit = k => D.wit.find(w => w.k === k);
function COPY(L) {
  const pt = L === 'pt';
  const n1 = x => (x < 10 ? Math.round(x*10)/10 : Math.round(x)).toLocaleString(pt ? 'pt-PT' : 'en-US');
  const ac = m => pt ? n1(area(m)*.404686) + '\u00a0ha' : n1(area(m)) + '\u00a0acres';
  const mt = x => pt ? Math.round(x/10)*10 + '\u00a0m' : (x < 100 ? Math.round(x*3.28084/5)*5 : Math.round(x*3.28084/50)*50).toLocaleString('en-US') + '\u00a0ft';
  const km = x => pt ? n1(x) + '\u00a0km' : n1(x*.621371) + '\u00a0miles';
  const c3 = D.cov[0][3], a3 = D.cov[1][3], p = x => Math.round(x) + (pt ? '\u00a0%' : '%');
  const lag = Math.round(D.arrB - D.arrA), windIn = Math.round(36 - D.sensM);
  const T = (en, po) => pt ? po : en;
  const see = T('See what it sees', 'Ver o que vê');
  const names = {lick:T('Mountain camera','Câmara da montanha'),car:T('Car','Carro'),moto:T('Rider','Motociclista'),phone:T('Phone','Telemóvel'),plane:T('Airliner','Avião'),hiker:T('Hiker','Caminhante')};
  return { names, ac, mt, km,
    lang: pt ? 'EN' : 'PT', langA: T('Mudar para português','Switch to English'), close: T('Close','Fechar'), time: T('Time','Hora'),
    since: m => m < 1 ? T('The fire starts','O fogo começa') : T(Math.floor(m)+' min in', 'Há '+Math.floor(m)+' min'),
    eye: (k, o) => [k === 'lick' ? T('Mountain camera: nothing','Câmara da montanha: nada') : names[k] + ', ' + km(o.D/1000),
      k === 'lick' ? T('The ridge hides the smoke until '+hm(D.lick.m),'A serra esconde o fumo até às '+hm(D.lick.m)) : T('Sees the smoke at '+hm(o.m),'Vê o fumo às '+hm(o.m))],
    lab: {eng:T('Engine','Viatura'), wind:T('Wind sensor','Sensor de vento'), now:T('Lookout','Lookout'), today:T('Camera alone','Só a câmara'), st:'Smith Creek', ham:'Mount Hamilton', fire:T('Fire','Fogo'), way:T('Direct way in','Caminho direto'), turn:T('Crew would be here','A equipa estaria aqui')},
    s: [
      {h1:T('Everyone is a lookout','Todos são vigias'), p:[T('One fire in the hills above San José, in a world where every phone, car, plane and satellite watches for smoke.','Um fogo nos montes de San José, num mundo onde cada telemóvel, carro, avião e satélite procura fumo.')], start:T('Start','Começar')},
      {h2:T('A fire starts behind Mount Hamilton','Um fogo começa atrás do Mount Hamilton'), p:[T('Dry grass, a steep canyon, no phone signal. Nobody knows yet.','Erva seca, um vale fundo, sem rede. Ainda ninguém sabe.')]},
      {h2:T('The mountain camera looks straight over it','A câmara da montanha olha por cima dele'), p:[T(`Gold is where it would see smoke within three minutes: <b>${p(c3)}</b> of these hills.`,`Dourado é onde ela veria fumo em três minutos: <b>${p(c3)}</b> destes montes.`)], eye:'lick', eyeT:see},
      {h2:T('Now everyone else looks too','Agora todos os outros também olham'), p:[T(`Cars, phones, planes. The same three minutes reach <b>${p(a3)}</b>.`,`Carros, telemóveis, aviões. Os mesmos três minutos chegam a <b>${p(a3)}</b>.`)]},
      {h2:T('A car sees it first','Um carro vê primeiro'), p:[T('It knows the direction, not the distance. One line on a map is only a doubt.','Sabe a direção, não a distância. Uma linha no mapa é só uma dúvida.')], eye:'car', eyeT:see},
      {h2:T('A second line makes it a place','A segunda linha faz dele um lugar'), p:[T(`A rider’s 360 camera, ${km(wit('moto').D/1000)} away. Where the lines cross, the fire is within <b>${mt(wit('moto').ax[0])}</b>.`,`A câmara 360 de um motociclista, a ${km(wit('moto').D/1000)}. Onde as linhas se cruzam, o fogo está a menos de <b>${mt(wit('moto').ax[0])}</b>.`)], eye:'moto', eyeT:see},
      {h2:T('The third one settles it','A terceira tira a dúvida'), p:[T(`Someone photographs the view from a peak. Three strangers agree, and the dispatcher gets one alert, not three.`,`Alguém fotografa a vista num cume. Três desconhecidos concordam, e quem despacha recebe um alerta, não três.`)], eye:'phone', eyeT:see},
      {h2:T('You are at the dispatch center','Estás no centro de despacho'), p:[T('Three detections, one place. What do you send?','Três deteções, um lugar. O que envias?')],
        trio:[[T('Dismiss','Descartar'),T(`The next to see it would be an airliner at ${hm(wit('plane').m)}. The mountain camera waits until ${hm(D.lick.m)}, at ${ac(D.lick.m)}. The story goes on with an initial attack.`,`O próximo a vê-lo seria um avião às ${hm(wit('plane').m)}. A câmara da montanha só às ${hm(D.lick.m)}, com ${ac(D.lick.m)}. A história segue com um ataque inicial.`)],
              [T('Smoke check','Verificar'),T(`One engine goes to look. It arrives at ${hm(D.arrA)}, to ${ac(D.arrA)}, and the rest leave only then. The story goes on with an initial attack.`,`Uma viatura vai ver. Chega às ${hm(D.arrA)}, com ${ac(D.arrA)}, e os outros só partem aí. A história segue com um ataque inicial.`)],
              [T('Initial attack','Ataque inicial'),T('Engines and a helicopter leave together. Three detections are enough to trust.','Viaturas e helicóptero partem juntos. Três deteções chegam para confiar.')]]},
      {h2:T('Smith Creek station rolls','Smith Creek arranca'), p:[T(`${km(D.km)} of mountain road. On the way, the cars ahead keep the fire in sight for them.`,`${km(D.km)} de estrada de montanha. No caminho, os carros à frente não perdem o fogo de vista.`)], long:1},
      {h2:T('The direct way in looks good','O caminho direto parece bom'), p:[T(`<b>${ac(D.arrA)}</b>, straight below the road. ${D.down[1]} minutes to walk down. ${D.r0i[1]} to climb back.`,`<b>${ac(D.arrA)}</b>, logo abaixo da estrada. ${D.down[1]} minutos a descer. ${D.r0i[1]} a subir.`)]},
      {h2:T('Then, far to the north, a gust','Então, longe a norte, uma rajada'), p:[T(`A sensor ${km(D.sensD/1000)} away feels the wind turn. It will reach the fire in <b>${windIn} minutes</b>.`,`Um sensor a ${km(D.sensD/1000)} sente o vento virar. Chega ao fogo em <b>${windIn} minutos</b>.`)]},
      {h2:T('Nobody walks down','Ninguém desce'), p:[], lces:[
        ['L',T('Lookouts','Vigias'),T('Five still on the smoke, plus one of their own','Cinco ainda no fumo, mais um da equipa')],
        ['C',T('Communications','Comunicações'),T('No signal here. Passed car to car','Aqui não há rede. Passa de carro em carro')],
        ['E',T('Escape routes','Caminhos de fuga'),T(`Highway 130, both ways. East closes first, ${hm(D.east)}`,`Highway 130, para os dois lados. A leste fecha primeiro, ${hm(D.east)}`)],
        ['S',T('Safety zone','Zona de segurança'),T('Paved lot at the observatory, up the road','Parque asfaltado do observatório, estrada acima')]]},
      {h2:T('The wind turns','O vento vira'), p:[T(`The fire runs uphill. At <b>${hm(D.r0i[2])}</b> it crosses the spot where the crew would have been working.`,`O fogo corre monte acima. Às <b>${hm(D.r0i[2])}</b> passa no sítio onde a equipa estaria a trabalhar.`)], long:1},
      {h2:T(`${lag} minutes`,`${lag} minutos`), p:[T('The size of the fire when the first engine gets there.','O tamanho do fogo quando chega a primeira viatura.')], cmp:1},
      {tall:1, h2:T('The warning that matters is the one that stops you walking down','O aviso que conta é o que te impede de descer'),
        p:[T('When everything detects, finding the fire is solved. What a crew still lacks is someone watching while they look at the ground.','Quando tudo deteta, encontrar o fogo está resolvido. O que falta à equipa é alguém a vigiar enquanto olha para o chão.')],
        again:T('From the start','Do início'), play:T('Explore the fire','Explorar o fogo'),
        lists:[[T('True today','Já existe'),[
            [T('The ground','O terreno'),T('Real elevation and roads. What each eye sees is worked out on it, not drawn.','Relevo e estradas reais. O que cada olho vê é calculado sobre ele, não desenhado.')],
            [T('The cameras','As câmaras'),T('More than 1,300 in California. Over half of their fires came before a 911 call.','Mais de 1300 na Califórnia. Mais de metade dos fogos chegou antes de uma chamada 911.')],
            ['LCES',T('Every wildland crew works by it. It asks for a human lookout, so this adds eyes and never replaces one.','É a regra de qualquer equipa florestal. Pede um vigia humano: isto soma olhos, nunca o substitui.')]]],
          [T('Imagined','Imaginado'),[
            [T('The network','A rede'),T('No car, phone or plane shares smoke sightings like this yet.','Nenhum carro, telemóvel ou avião partilha avistamentos de fumo assim, por agora.')],
            [T('The fire','O fogo'),T('This fire never happened. Its spread is a simple model, not a forecast.','Este fogo nunca aconteceu. A propagação é um modelo simples, não uma previsão.')]]],
          [T('Assumed','Assumido'),[
            [T('Smoke','Fumo'),T(`Rises ${mt(20)} a minute. Faster smoke helps the mountain camera most.`,`Sobe ${mt(20)} por minuto. Se subir mais depressa, quem mais ganha é a câmara da montanha.`)],
            [T('One camera','Uma câmara'),T('Only the Mount Hamilton site is modelled. Others nearby could see it sooner.','Só o ponto do Mount Hamilton está no modelo. Outras por perto poderiam ver antes.')],
            [T('Satellites','Satélites'),T('They find heat, not smoke, and pass on a schedule. Left out of these times.','Encontram calor, não fumo, e passam a horas certas. Ficaram fora destes tempos.')],
            [T('The engine','A viatura'),T(`Averages ${pt?'40 km/h':'25 mph'} on Highway 130, after one minute to leave.`,`Média de 40 km/h na Highway 130, depois de um minuto para sair.`)]]],
          [T('To ask a firefighter','Para perguntar a um bombeiro'),[
            [T('What would have made you walk down anyway?','O que te faria descer na mesma?'),''],
            [T('Whose word would you need before you trusted it?','A palavra de quem precisavas para confiares?'),'']]]],
        src:T('Terrain: USGS, AWS Terrain Tiles. Roads and buildings: © OpenStreetMap contributors, OpenFreeMap. Camera figures: ','Terreno: USGS, AWS Terrain Tiles. Estradas e edifícios: © OpenStreetMap contributors, OpenFreeMap. Números das câmaras: ')+'<a href="https://www.fire.ca.gov/our-impact/achievements/technological-innovation-and-workforce-expansion">CAL FIRE</a>. LCES: <a href="https://www.nwcg.gov/6mfs/day-in-history/lces-june-26-1990">NWCG</a>.'}
    ],
    cmp: {now:T('With everyone looking','Com todos a olhar'), today:T('With the mountain camera alone','Só com a câmara da montanha'), goal:T('CAL FIRE’s goal for 95% of fires','Meta da CAL FIRE para 95 % dos fogos'), goalV:pt?'4\u00a0ha':'10\u00a0acres'}
  };
}
