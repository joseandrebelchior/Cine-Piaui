/* Dados do site: palpites, premiações, filmes e datas. */
/* Palpites: [nome, detalhe, % indicação, % vitória, justificativa, link da imagem, indicado?] */
const P={
filme:[['A Odisseia','Christopher Nolan',97,38],['A Bola Preta','Javier Calvo e Javier Ambrossi',96,22],['Tudo Pode Ser Visto','Nathan Fielder e Lance Oppenheim',92,12],['Wild Horse Nine','Martin McDonagh',95,9],['Devoradores de Estrelas','Phil Lord e Christopher Miller',92,6],['A Grande Estreia','Jesse Eisenberg',90,4],['Duna: Parte Três','Denis Villeneuve',89,4],['O Convite','Olivia Wilde',89,2],['All of a Sudden','Ryusuke Hamaguchi',50,1],['Artificial','Luca Guadagnino',45,1],['Obsessão','Curry Barker',41,.5],['I Play Rocky','Peter Farrelly',24,.3],['Elsinore','Simon Stone',13,.2],['Fjord','Cristian Mungiu',12,.2],['Digger','Alejandro G. Iñárritu',8,.1],['Possible Love','Lee Chang-dong',7,.1],['Club Kid','Jordan Firstman',6,.1]],
direcao:[['Christopher Nolan','A Odisseia',96,55],['Javier Calvo e Javier Ambrossi','A Bola Preta',90,25],['Nathan Fielder e Lance Oppenheim','Tudo Pode Ser Visto',75,8],['Martin McDonagh','Wild Horse Nine',60,6],['Ryusuke Hamaguchi','All of a Sudden',45,3],['Olivia Wilde','O Convite',40,2],['Denis Villeneuve','Duna: Parte Três',35,1]],
ator:[['John Malkovich','Wild Horse Nine',96,40],['Matt Damon','A Odisseia',94,30],['Andrew Scott','Elsinore',70,12],['Robert Pattinson','Primetime',45,6],['Tom Cruise','Digger',31,5],['Pedro Pascal','Behemoth!',35,4],['Ryan Gosling','Devoradores de Estrelas',25,3]],
atriz:[['Julianne Moore','A Grande Estreia',96,50],['Olivia Wilde','O Convite',90,15],['Sandra Hüller','Rose',73,13],['Inde Navarrette','Obsessão',87,12],['Jessica Lange',"Long Day's Journey into Night",40,5],['Emily Blunt','Disclosure Day',25,3],['Zendaya','Duna: Parte Três',17,2]],
coator:[['Paul Giamatti','A Grande Estreia',95,35],['Andrew Garfield','Artificial',80,25],['Sam Rockwell','Wild Horse Nine',80,15],['Guitarricadelafuente','A Bola Preta',55,10],['John Leguizamo','A Odisseia',55,8],['Edward Norton','O Convite',40,4],['Colman Domingo','Michael',25,3]],
coatriz:[['Anne Hathaway','A Odisseia',94,30],['Penélope Cruz','A Bola Preta',80,20],['Amanda Seyfried','Tudo Pode Ser Visto',60,18],['Sandra Hüller','Devoradores de Estrelas',75,15],['Samantha Morton','A Odisseia',50,7],['Olivia Colman','Elsinore',18,3],["Kate O'Flynn",'Tender Loving Care',15,2]],
rorig:[['Wild Horse Nine','Martin McDonagh',97,45],['A Grande Estreia','Jesse Eisenberg',80,20],['Artificial','Simon Rich',70,15],['Obsessão','Curry Barker',50,8],['Club Kid','Jordan Firstman',35,4],['Fjord','Cristian Mungiu',30,3],['Tender Loving Care','Mike Leigh',20,2]],
radap:[['A Bola Preta','Ambrossi, Calvo e Conejero',98,40],['A Odisseia','Christopher Nolan',85,25],['O Convite','Rashida Jones e Will McCormack',75,12],['Devoradores de Estrelas','Drew Goddard',75,12],['All of a Sudden','Hamaguchi e Léa Le Dimna',45,5],['Duna: Parte Três','Villeneuve e Brian K. Vaughan',30,3],['Cliff Booth','Quentin Tarantino',20,2]],
intl:[['A Bola Preta','Espanha',97,60],['Fjord','Romênia',85,15],['All of a Sudden','Japão',85,12],['A Terra do Meu Pai','Polônia',70,6],['Minotaur','França',65,5],['Possible Love','Coreia do Sul',45,2],['Feito Pipa','Brasil',5,.5]],
anim:[['Wildwood','Laika',97,55],['Toy Story 5','Pixar',90,20],['Ray Gunn','Netflix',85,12],['Iron Boy','Sony Pictures Classics',60,5],['Shaun the Sheep','Aardman',45,4],['Tangles','IFC',40,3],['Forgotten Island','DreamWorks',30,1]],
doc:[['Tudo Pode Ser Visto','Fielder e Oppenheim',90,45],['NAZA','Neon',90,20],['Once Upon a Time in Harlem','Neon',85,12],['American Doctor','Watermelon Pictures',80,10],['Rehearsals for a Revolution','Sony Pictures Classics',80,8],['Everybody to Kenmure Street','Icarus Films',45,3]],
vfx:[['A Odisseia','Universal',95,35],['Devoradores de Estrelas','Amazon MGM',97,30],['Duna: Parte Três','Warner Bros.',90,20],['Godzilla Minus Zero','GKIDS',77,10],['Whalefall','20th Century',50,3],['Wildwood','Laika',40,2]],
make:[['Werwulf','Focus Features',95,45],['A Odisseia','Universal',80,20],['Digger','Warner Bros.',60,10],['Michael','Lionsgate',55,10],['Wicker','Black Bear',45,5],['Rose','Mubi',30,2]],
song:[['La Nieve','A Bola Preta',97,40],['This City May Have Chewed Me Up','A Grande Estreia',85,20],['One Right Here','Maserati: The Brothers',70,10],["When I'm Home",'A Odisseia',65,10],['The Better Part of Bravery','Wildwood',60,8],['I Knew It, I Knew You','Toy Story 5',40,4]],
gdrama:[['A Odisseia','Christopher Nolan',97,40],['A Bola Preta','Calvo e Ambrossi',95,25],['Elsinore','Simon Stone',68,6],['Duna: Parte Três','Denis Villeneuve',60,8],['Fjord','Cristian Mungiu',57,8],['Club Kid','Jordan Firstman',30,3],['Possible Love','Lee Chang-dong',26,2]],
gcom:[['O Convite','Olivia Wilde',90,30],['Devoradores de Estrelas','Lord e Miller',78,20],['A Grande Estreia','Jesse Eisenberg',70,15],['Obsessão','Curry Barker',58,10],['Artificial','Luca Guadagnino',50,12],['I Play Rocky','Peter Farrelly',44,8],['Digger','Alejandro G. Iñárritu',17,2]],
elenco:[['A Odisseia','Universal',90,30],['A Grande Estreia','A24',85,25],['Wild Horse Nine','Searchlight',85,20],['O Convite','A24',75,10],['A Bola Preta','Netflix',60,8],['Devoradores de Estrelas','Amazon MGM',50,5],['Duna: Parte Três','Warner Bros.',40,2]]
};
const PEOPLE=new Set(['direcao','ator','atriz','coator','coatriz','ator_drama','atriz_drama','ator_com','atriz_com','jovem']);
const OSC=[['Melhor Filme','filme',10],['Direção','direcao'],['Ator','ator'],['Atriz','atriz'],['Ator Coadjuvante','coator'],['Atriz Coadjuvante','coatriz'],['Roteiro Original','rorig'],['Roteiro Adaptado','radap'],['Elenco','elenco'],['Filme Internacional','intl'],['Animação','anim'],['Documentário','doc'],['Fotografia','foto'],['Montagem','montagem'],['Design de Produção','prod'],['Figurino','figurino'],['Maquiagem e Penteado','make'],['Trilha Sonora','trilha'],['Canção Original','song'],['Som','som'],['Efeitos Visuais','vfx']];
const AW=[
{id:'oscar',nome:'Oscar',ed:'99ª cerimônia',ind:'2027-01-21',cer:'2027-03-14',vagas:5,fase:'cotados',cats:OSC},
{id:'cc',nome:"Critics' Choice",ed:'32ª edição',info:'Às 21h de Brasília',ind:'2026-12-04',cer:'2027-01-03',vagas:6,fase:'cotados',cats:[['Melhor Filme','filme',10],['Direção','direcao'],['Ator','ator'],['Atriz','atriz'],['Ator Coadjuvante','coator'],['Atriz Coadjuvante','coatriz'],['Jovem Ator ou Atriz','jovem'],['Elenco','elenco'],['Roteiro Original','rorig'],['Roteiro Adaptado','radap'],['Fotografia','foto'],['Design de Produção','prod'],['Montagem','montagem'],['Figurino','figurino'],['Cabelo e Maquiagem','make'],['Efeitos Visuais','vfx'],['Dublês','dubles'],['Animação','anim'],['Comédia','comedia'],['Língua Estrangeira','intl'],['Canção Original','song'],['Trilha Sonora','trilha'],['Som','som']]},
{id:'gg',nome:'Globo de Ouro',ed:'84ª cerimônia',ind:'2026-12-07',cer:'2027-01-10',vagas:6,fase:'cotados',info:'Apresentação de Nikki Glaser',cats:[['Filme Drama','gdrama'],['Filme Comédia ou Musical','gcom'],['Direção','direcao'],['Ator Drama','ator_drama'],['Atriz Drama','atriz_drama'],['Ator Comédia ou Musical','ator_com'],['Atriz Comédia ou Musical','atriz_com'],['Ator Coadjuvante','coator'],['Atriz Coadjuvante','coatriz'],['Roteiro','roteiro'],['Língua Não Inglesa','intl'],['Animação','anim'],['Trilha Sonora','trilha'],['Canção Original','song'],['Bilheteria','bilheteria',8]],note:'Tudo Pode Ser Visto concorre só em Bilheteria no Globo de Ouro.'},
{id:'bafta',nome:'BAFTA',ed:'80ª edição',ind:'2027-01-19',cer:'2027-02-21',vagas:5,fase:'cotados',info:'Em Londres',cats:[['Melhor Filme','filme',5],['Filme Britânico','brit',10],['Direção','direcao',6],['Ator','ator',6],['Atriz','atriz',6],['Ator Coadjuvante','coator',6],['Atriz Coadjuvante','coatriz',6],['Roteiro Original','rorig',5],['Roteiro Adaptado','radap',5],['Língua Não Inglesa','intl',5],['Animação','anim',3],['Documentário','doc',5],['Elenco','elenco',5]],note:'A lista longa do BAFTA sai em 7 de janeiro.'},
{id:'aa',nome:'Actor Awards',ed:'33ª edição',ind:null,indTxt:'janeiro',cer:'2027-02-28',vagas:5,fase:'cotados',info:'Ao vivo na Netflix, às 22h de Brasília',cats:[['Elenco','elenco'],['Ator','ator'],['Atriz','atriz'],['Ator Coadjuvante','coator'],['Atriz Coadjuvante','coatriz'],['Dublês','dubles']],note:'É o antigo SAG Awards. A data das indicações ainda não saiu.'}];
const AWm=Object.fromEntries(AW.map(a=>[a.id,a]));
const GD=[['A Odisseia',96.6],['A Bola Preta',95.9],['Wild Horse Nine',94.8],['Tudo Pode Ser Visto',92.3],['Devoradores de Estrelas',91.8],['A Grande Estreia',90,1],['O Convite',89,1],['Duna: Parte Três',88.8],['All of a Sudden',50,1],['Artificial',45,1],['Obsessão',40.7],['I Play Rocky',24.2],['Elsinore',13.3],['Fjord',12],['Digger',8.2],['Possible Love',6.8],['Club Kid',5.6],['Wildwood',4.2],['A Terra do Meu Pai',2.2],['Being Heumann',2,1]];
/* Filmes: título no Brasil, original, direção, categorias, situação, detalhe, link do pôster */
const F=[
['A Odisseia','The Odyssey','Christopher Nolan','filme direcao atuacao roteiro tec','digital','Compra digital desde 18/nov no Prime Video, Apple TV, Google TV/YouTube e Claro TV+. Aluguel no Vivo Play a partir de 23/dez.'],
['A Bola Preta','La Bola Negra','Javier Calvo e Javier Ambrossi','filme direcao atuacao roteiro intl tec','breve','Estreia nos cinemas em 21/jan/2027, pela Paris Filmes.'],
['Wild Horse Nine','','Martin McDonagh','filme direcao atuacao roteiro','tbd','Sem data de estreia no Brasil.'],
['Tudo Pode Ser Visto','You Can See Everything','Nathan Fielder e Lance Oppenheim','filme direcao atuacao doc','cinema','Em cartaz desde 26/nov.'],
['Devoradores de Estrelas','Project Hail Mary','Phil Lord e Christopher Miller','filme atuacao roteiro tec','stream','No catálogo do Prime Video. Também dá pra alugar.'],
['A Grande Estreia','The Debut','Jesse Eisenberg','filme atuacao roteiro tec','breve','Estreia nos cinemas em 28/jan/2027, pela Imagem Filmes.'],
['O Convite','The Invite','Olivia Wilde','filme direcao atuacao roteiro','tbd','Passou nos cinemas a partir de 9/jul. Lançamento digital a confirmar.'],
['Duna: Parte Três','Dune: Part Three','Denis Villeneuve','filme direcao atuacao roteiro tec','breve','Estreia nos cinemas em 17/dez, com sessões antecipadas em 15 e 16/dez.'],
['All of a Sudden','','Ryusuke Hamaguchi','filme direcao atuacao roteiro intl','tbd',''],
['Artificial','','Luca Guadagnino','filme atuacao roteiro tec','breve','Estreia nos cinemas em 21/jan/2027, pela Paris Filmes.'],
['Obsessão','Obsession','Curry Barker','filme atuacao roteiro','stream','No catálogo do Prime Video desde 14/nov. Também dá pra alugar.'],
['I Play Rocky','','Peter Farrelly','filme atuacao','tbd',''],
['Elsinore','','Simon Stone','filme atuacao','tbd',''],
['Fjord','','Cristian Mungiu','filme atuacao roteiro intl','breve','Estreia nos cinemas em 4/fev/2027, pela Diamond Films.'],
['Digger','','Alejandro G. Iñárritu','filme atuacao tec','tbd','Passou nos cinemas a partir de 1º/out. Lançamento digital a confirmar.'],
['Possible Love','','Lee Chang-dong','filme atuacao roteiro intl','tbd',''],
['Club Kid','','Jordan Firstman','filme roteiro','tbd',''],
['Wildwood','','Laika','filme anim tec','tbd',''],
['Being Heumann','','Sian Heder','filme atuacao','tbd',''],
['A Terra do Meu Pai','Fatherland','Paweł Pawlikowski','filme atuacao intl','tbd',''],
['Cliff Booth','The Further Mis-Adventures of Cliff Booth','roteiro de Quentin Tarantino','roteiro atuacao tec','tbd',''],
['Michael','','Antoine Fuqua','atuacao tec','digital','Compra e aluguel no Prime Video.'],
['Tender Loving Care','','Mike Leigh','atuacao roteiro','tbd',''],
['Primetime','','Lance Oppenheim','atuacao','tbd',''],
['O Último Batedor de Carteiras','The Only Living Pickpocket in New York','Noah Segan','atuacao','tbd',''],
['Rose','','com Sandra Hüller','atuacao intl tec','tbd',''],
['Behemoth!','','Tony Gilroy','atuacao tec','tbd',''],
['Disclosure Day','','Steven Spielberg','atuacao tec','tbd',''],
["Long Day's Journey into Night",'','com Jessica Lange','atuacao','tbd',''],
['Minotaur','','Andrey Zvyagintsev','intl roteiro','tbd',''],
['Covarde','Coward','Lukas Dhont','intl','breve','Estreia nos cinemas em 31/dez.'],
['Feito Pipa','','Allan Deberton','intl','tbd','Representante do Brasil no Oscar.'],
['Toy Story 5','','Pixar','anim','tbd',''],
['Ray Gunn','','Netflix','anim','tbd',''],
['NAZA','','documentário','doc','tbd',''],
['Werwulf','','Robert Eggers','tec','tbd',''],
['Godzilla Minus Zero','','Takashi Yamazaki','tec','tbd','']
].map(r=>({t:r[0],o:r[1],d:r[2],tags:r[3].split(' '),s:r[4],w:r[5],img:r[6]||'',id:(r[1]||r[0]).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-')}));
const TG={todos:'Todos',filme:'Melhor Filme',direcao:'Direção',atuacao:'Atuação',roteiro:'Roteiro',intl:'Internacional',anim:'Animação',doc:'Documentário',tec:'Técnicas'};
const WS={stream:'Streaming',digital:'Compra ou aluguel',cinema:'Nos cinemas',breve:'Estreia marcada',tbd:'A confirmar'};
const CAL=[['2026-12-04',"Critics' Choice anuncia os indicados",'A cerimônia é em 3 de janeiro.'],['2026-12-07','Globo de Ouro anuncia os indicados','A cerimônia é em 10 de janeiro.'],['2026-12-15','Oscar divulga as pré-listas','Efeitos visuais e outras categorias técnicas caem para os finalistas.'],['2027-01-03',"Cerimônia do Critics' Choice",''],['2027-01-07','BAFTA divulga a lista longa',''],['2027-01-10','Cerimônia do Globo de Ouro',''],['2027-01-19','BAFTA anuncia os indicados',''],['2027-01-21','Oscar anuncia os indicados',''],['2027-02-21','Cerimônia do BAFTA','Em Londres.'],['2027-02-28','Cerimônia do Actor Awards','O antigo SAG Awards, com transmissão pela Netflix. As indicações saem em janeiro.'],['2027-03-14','Cerimônia do Oscar','A 99ª edição.']];

/* Distribuidora de cada filme, quando confirmada */
const STUDIO={'A Odisseia':'Universal','A Bola Preta':'Netflix','Wild Horse Nine':'Searchlight','Devoradores de Estrelas':'Amazon MGM','A Grande Estreia':'A24','O Convite':'A24','Duna: Parte Três':'Warner Bros.','Digger':'Warner Bros.','Fjord':'Neon','Possible Love':'Netflix','Minotaur':'Mubi','A Terra do Meu Pai':'Mubi','Rose':'Mubi','Michael':'Lionsgate','Werwulf':'Focus Features','Behemoth!':'Searchlight','Disclosure Day':'Universal','O Último Batedor de Carteiras':'Sony Pictures Classics','Wicker':'Black Bear','Godzilla Minus Zero':'GKIDS','Spider-Man: Brand New Day':'Sony Pictures','Backrooms':'A24','I Love Boosters':'Neon','Wuthering Heights':'Warner Bros.','28 Years Later: The Bone Temple':'Sony Pictures','The Furious':'Lionsgate','Cliff Booth':'Netflix','Coyote vs. Acme':'Ketchup Entertainment','Tuner':'Black Bear','Power Ballad':'Lionsgate','The Sheep Detectives':'Amazon MGM','Club Kid':'A24','Wildwood':'Laika','Tudo Pode Ser Visto':'A24','Elsinore':'Focus Features','I Play Rocky':'Amazon MGM','Artificial':'Neon','All of a Sudden':'Neon','Obsessão':'Focus Features','Being Heumann':'Apple','Mouse':'IFC','Josephine':'Sumerian'};

/* Meus palpites publicados. O painel (/admin) salva por cima destes.
   Cada linha: n = nome, s = detalhe (direção ou filme), i = % indicação, v = % vitória, j = porquê, o = título original pro pôster */
const PALPITES={
  cc:{
    filme:{upd:'2026-12-04',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:100,v:42},
      {n:'Tudo Pode Ser Visto',s:'Nathan Fielder e Lance Oppenheim',i:100,v:35},
      {n:'La Bola Negra',s:'Javier Calvo e Javier Ambrossi',i:100,v:12},
      {n:'O Convite',s:'Olivia Wilde',i:97,v:1},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:92,v:2},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:92,v:8},
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:90,v:0},
      {n:'A Estreia',s:'Jesse Eisenberg',i:76,v:0,o:'The Debut'},
      {n:'Artificial',s:'Luca Guadagnino',i:74,v:0},
      {n:'Obsessão',s:'Curry Barker',i:61,v:0},
      {n:'Club Kid',s:'Jordan Firstman',i:57,v:0},
      {n:'All of a Sudden',s:'Ryusuke Hamaguchi',i:43,v:0},
      {n:'Possible Love',s:'Lee Chang-dong',i:38,v:0},
      {n:'Wildwood',s:'Laika',i:23,v:0},
      {n:'I Play Rocky',s:'Peter Farrelly',i:21,v:0},
      {n:'Elsinore',s:'Simon Stone',i:18,v:0},
      {n:'Digger',s:'Alejandro G. Iñárritu',i:8,v:0}
    ]}
  },
  /* Oscar: prévia de 5/dez, só chance de indicação por enquanto */
  oscar:{
    filme:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:96.83},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:96.15},
      {n:'Tudo Pode Ser Visto',s:'Nathan Fielder e Lance Oppenheim',i:93.25},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:95.14},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:84.95},
      {n:'O Convite',s:'Olivia Wilde',i:91.57},
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:93.18},
      {n:'A Grande Estreia',s:'Jesse Eisenberg',i:77.67},
      {n:'Artificial',s:'Luca Guadagnino',i:42.31},
      {n:'I Play Rocky',s:'Peter Farrelly',i:32.79}
    ]},
    direcao:{upd:'2026-12-05',rows:[
      {n:'Christopher Nolan',s:'A Odisseia',i:95.91},
      {n:'Nathan Fielder e Lance Oppenheim',s:'Tudo Pode Ser Visto',i:80.1},
      {n:'Javier Calvo e Javier Ambrossi',s:'A Bola Preta',i:94.71},
      {n:'Olivia Wilde',s:'O Convite',i:72.76},
      {n:'Denis Villeneuve',s:'Duna: Parte Três',i:35.85}
    ]},
    ator:{upd:'2026-12-05',rows:[
      {n:'Andrew Scott',s:'Elsinore',i:91.54},
      {n:'John Malkovich',s:'Wild Horse Nine',i:96.05},
      {n:'Matt Damon',s:'A Odisseia',i:93.8},
      {n:'Ryan Gosling',s:'Devoradores de Estrelas',i:62.65},
      {n:'Anthony Ippolito',s:'I Play Rocky',i:32.56}
    ]},
    atriz:{upd:'2026-12-05',rows:[
      {n:'Julianne Moore',s:'A Grande Estreia',i:95.74},
      {n:'Olivia Wilde',s:'O Convite',i:91.95},
      {n:'Inde Navarrette',s:'Obsessão',i:86.93},
      {n:'Sandra Hüller',s:'Rose',i:74.48},
      {n:'Jeon Do-yeon',s:'Possible Love',i:32.46}
    ]},
    coator:{upd:'2026-12-05',rows:[
      {n:'Andrew Garfield',s:'Artificial',i:87.81},
      {n:'Paul Giamatti',s:'A Grande Estreia',i:94.98},
      {n:'Sam Rockwell',s:'Wild Horse Nine',i:90.32},
      {n:'Guitarricadelafuente',s:'A Bola Preta',i:77.1},
      {n:'Robert Pattinson',s:'A Odisseia',i:7.53}
    ]},
    coatriz:{upd:'2026-12-05',rows:[
      {n:'Amanda Seyfried',s:'Tudo Pode Ser Visto',i:72.14},
      {n:'Penélope Cruz',s:'O Convite',i:75.44},
      {n:'Samantha Morton',s:'A Odisseia',i:88.56},
      {n:'Anne Hathaway',s:'A Odisseia',i:93.68},
      {n:'Tao Okamoto',s:'All of a Sudden',i:64.35}
    ]},
    rorig:{upd:'2026-12-05',rows:[
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:97.23},
      {n:'A Grande Estreia',s:'Jesse Eisenberg',i:94.53},
      {n:'Artificial',s:'Simon Rich',i:74.01},
      {n:'Club Kid',s:'Jordan Firstman',i:59.43},
      {n:'Obsessão',s:'Curry Barker',i:71.32}
    ]},
    radap:{upd:'2026-12-05',rows:[
      {n:'O Convite',s:'Rashida Jones e Will McCormack',i:96.74},
      {n:'A Bola Preta',s:'Ambrossi, Calvo e Conejero',i:98.08},
      {n:'Devoradores de Estrelas',s:'Drew Goddard',i:89.4},
      {n:'A Odisseia',s:'Christopher Nolan',i:94.74},
      {n:'All of a Sudden',s:'Hamaguchi e Léa Le Dimna',i:75.38}
    ]},
    elenco:{upd:'2026-12-05',rows:[
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:96.81},
      {n:'A Odisseia',s:'Christopher Nolan',i:95.6},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:86.11},
      {n:'O Convite',s:'Olivia Wilde',i:48.58},
      {n:'I Play Rocky',s:'Peter Farrelly',i:39.26}
    ]},
    intl:{upd:'2026-12-05',rows:[
      {n:'A Bola Preta',s:'Espanha',i:96.9},
      {n:'All of a Sudden',s:'Japão',i:94.99},
      {n:'Possible Love',s:'Coreia do Sul',i:87.34},
      {n:'Fjord',s:'Romênia',i:82.42},
      {n:'Rose',s:'Áustria',i:49.64}
    ]},
    anim:{upd:'2026-12-05',rows:[
      {n:'Wildwood',s:'Laika',i:97.62},
      {n:'Toy Story 5',s:'Pixar',i:95.43},
      {n:'Iron Boy',s:'Sony Pictures Classics',i:74.22},
      {n:'Tangles',s:'IFC',i:65.37},
      {n:'Ray Gunn',s:'Netflix',i:41.67}
    ]},
    doc:{upd:'2026-12-05',rows:[
      {n:'Tudo Pode Ser Visto',s:'Fielder e Oppenheim',i:93.82},
      {n:'Once Upon a Time in Harlem',s:'Neon',i:96.27},
      {n:'NAZA',s:'Neon',i:96.67},
      {n:'American Doctor',s:'Watermelon Pictures',i:78.43},
      {n:'The History of Concrete',s:'John Wilson',i:13.63}
    ]},
    foto:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:97.31},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:95.83},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:92.68},
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:77.11},
      {n:'Tudo Pode Ser Visto',s:'Nathan Fielder e Lance Oppenheim',i:19.93}
    ]},
    montagem:{upd:'2026-12-05',rows:[
      {n:'Tudo Pode Ser Visto',s:'Nathan Fielder e Lance Oppenheim',i:88.56},
      {n:'A Odisseia',s:'Christopher Nolan',i:96.84},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:95.44},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:71.16},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:45.49}
    ]},
    prod:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:97.26},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:94.11},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:93.6},
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:85.77},
      {n:'Werwulf',s:'Robert Eggers',i:52.95}
    ]},
    figurino:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:96.58},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:89.93},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:94.68},
      {n:'Sense and Sensibility',s:'Georgia Oakley',i:75.02},
      {n:'Werwulf',s:'Robert Eggers',i:63.15}
    ]},
    make:{upd:'2026-12-05',rows:[
      {n:'Werwulf',s:'Robert Eggers',i:93.6},
      {n:'Digger',s:'Alejandro G. Iñárritu',i:88.17},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:82.83},
      {n:'Wicker',s:'',i:69.45},
      {n:'A Odisseia',s:'Christopher Nolan',i:93.5}
    ]},
    trilha:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Ludwig Göransson',i:97.17},
      {n:'A Bola Preta',s:'Raül Refree',i:95.85},
      {n:'Devoradores de Estrelas',s:'Daniel Pemberton',i:90.0},
      {n:'Duna: Parte Três',s:'Hans Zimmer',i:73.58},
      {n:'Tudo Pode Ser Visto',s:'',i:26.7}
    ]},
    song:{upd:'2026-12-05',rows:[
      {n:'La Nieve',s:'A Bola Preta',i:97.53},
      {n:'I Knew It, I Knew You',s:'Toy Story 5',i:90.21},
      {n:'This City May Have Chewed Me Up',s:'A Grande Estreia',i:94.42},
      {n:"When I'm Home",s:'A Odisseia',i:65.14},
      {n:'Your God Is Sleeping',s:'Behemoth!',i:3.29}
    ]},
    som:{upd:'2026-12-05',rows:[
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:96.82},
      {n:'A Odisseia',s:'Christopher Nolan',i:97.61},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:95.52},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:86.57},
      {n:'Godzilla Minus Zero',s:'Takashi Yamazaki',i:56.22}
    ]},
    vfx:{upd:'2026-12-05',rows:[
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:97.37},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:96.77},
      {n:'Godzilla Minus Zero',s:'Takashi Yamazaki',i:93.13},
      {n:'Wildwood',s:'Travis Knight',i:69.49},
      {n:'Spider-Man: Brand New Day',s:'Destin Daniel Cretton',i:7.98}
    ]}
  },
  /* Globo de Ouro: só chance de indicação por enquanto. Sem v, o site não mostra % de vitória. */
  gg:{
    gdrama:{upd:'2026-12-05',rows:[
      {n:'A Odisseia',s:'Christopher Nolan',i:97.13},
      {n:'A Bola Preta',s:'Javier Calvo e Javier Ambrossi',i:96.77},
      {n:'Duna: Parte Três',s:'Denis Villeneuve',i:92.46},
      {n:'All of a Sudden',s:'Ryusuke Hamaguchi',i:89.83},
      {n:'Elsinore',s:'Simon Stone',i:68.54},
      {n:'Possible Love',s:'Lee Chang-dong',i:30.38}
    ]},
    gcom:{upd:'2026-12-05',rows:[
      {n:'O Convite',s:'Olivia Wilde',i:97.68},
      {n:'A Grande Estreia',s:'Jesse Eisenberg',i:95.85},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:98.66},
      {n:'Devoradores de Estrelas',s:'Phil Lord e Christopher Miller',i:95.73},
      {n:'Obsessão',s:'Curry Barker',i:78.78},
      {n:'Artificial',s:'Luca Guadagnino',i:62.58}
    ]},
    direcao:{upd:'2026-12-05',rows:[
      {n:'Christopher Nolan',s:'A Odisseia',i:98.76},
      {n:'Javier Calvo e Javier Ambrossi',s:'A Bola Preta',i:97.80},
      {n:'Olivia Wilde',s:'O Convite',i:94.09},
      {n:'Martin McDonagh',s:'Wild Horse Nine',i:94.64},
      {n:'Denis Villeneuve',s:'Duna: Parte Três',i:76.96},
      {n:'Phil Lord e Christopher Miller',s:'Devoradores de Estrelas',i:30.20}
    ]},
    ator_drama:{upd:'2026-12-05',rows:[
      {n:'Andrew Scott',s:'Elsinore',i:98.04},
      {n:'Matt Damon',s:'A Odisseia',i:97.92},
      {n:'Robert Pattinson',s:'Primetime',i:95.11},
      {n:'John Turturro',s:'O Último Batedor de Carteiras',i:82.27},
      {n:'Pedro Pascal',s:'Behemoth!',i:63.81},
      {n:'Jaafar Jackson',s:'Michael',i:39.49}
    ]},
    atriz_drama:{upd:'2026-12-05',rows:[
      {n:'Sandra Hüller',s:'Rose',i:97.31},
      {n:'Virginie Efira',s:'All of a Sudden',i:95.09},
      {n:'Ruth Madeley',s:'Being Heumann',i:85.51},
      {n:'Renate Reinsve',s:'Fjord',i:81.43},
      {n:'Jeon Do-yeon',s:'Possible Love',i:76.40},
      {n:'Emily Blunt',s:'Disclosure Day',i:66.63}
    ]},
    ator_com:{upd:'2026-12-05',rows:[
      {n:'John Malkovich',s:'Wild Horse Nine',i:98.66},
      {n:'Ryan Gosling',s:'Devoradores de Estrelas',i:97.56},
      {n:'Seth Rogen',s:'O Convite',i:95.12},
      {n:'Anthony Ippolito',s:'I Play Rocky',i:88.29},
      {n:'Tom Cruise',s:'Digger',i:88.66},
      {n:'Brad Pitt',s:'Cliff Booth',i:29.48}
    ]},
    atriz_com:{upd:'2026-12-05',rows:[
      {n:'Julianne Moore',s:'A Grande Estreia',i:98.05},
      {n:'Olivia Wilde',s:'O Convite',i:98.31},
      {n:'Inde Navarrette',s:'Obsessão',i:97.27},
      {n:'Olivia Colman',s:'Wicker',i:91.81},
      {n:'Zendaya',s:'The Drama',i:93.50},
      {n:'Marion Bailey',s:'Tender Loving Care',i:31.85}
    ]},
    coator:{upd:'2026-12-05',rows:[
      {n:'Andrew Garfield',s:'Artificial',i:95.01},
      {n:'Paul Giamatti',s:'A Grande Estreia',i:97.11},
      {n:'Sam Rockwell',s:'Wild Horse Nine',i:96.59},
      {n:'Guitarricadelafuente',s:'A Bola Preta',i:90.16},
      {n:'John Leguizamo',s:'A Odisseia',i:88.67},
      {n:'Edward Norton',s:'O Convite',i:80.07}
    ]},
    coatriz:{upd:'2026-12-05',rows:[
      {n:'Penélope Cruz',s:'O Convite',i:92.97},
      {n:'Samantha Morton',s:'A Odisseia',i:94.14},
      {n:'Anne Hathaway',s:'A Odisseia',i:96.49},
      {n:'Tao Okamoto',s:'All of a Sudden',i:89.56},
      {n:'Olivia Colman',s:'Elsinore',i:60.17},
      {n:'Sandra Hüller',s:'Devoradores de Estrelas',i:28.22}
    ]},
    roteiro:{upd:'2026-12-05',rows:[
      {n:'O Convite',s:'Will McCormack e Rashida Jones',i:96.47},
      {n:'Wild Horse Nine',s:'Martin McDonagh',i:97.79},
      {n:'A Bola Preta',s:'Javier Calvo, Javier Ambrossi e Alberto Conejero',i:96.32},
      {n:'A Grande Estreia',s:'Jesse Eisenberg',i:91.90},
      {n:'A Odisseia',s:'Christopher Nolan',i:86.23},
      {n:'Devoradores de Estrelas',s:'Drew Goddard',i:15.58}
    ]},
    intl:{upd:'2026-12-05',rows:[
      {n:'A Bola Preta',s:'Espanha',i:96.38},
      {n:'All of a Sudden',s:'Japão',i:96.24},
      {n:'Possible Love',s:'Coreia do Sul',i:94.71},
      {n:'Fjord',s:'Romênia',i:91.36},
      {n:'A Terra do Meu Pai',s:'Polônia',i:76.18},
      {n:'Rose',s:'Áustria',i:77.99}
    ]},
    anim:{upd:'2026-12-05',rows:[
      {n:'Wildwood',s:'Laika',i:98.98},
      {n:'Toy Story 5',s:'Pixar',i:97.66},
      {n:'Hoppers',s:'Pixar',i:90.78},
      {n:'Coyote vs. Acme',s:'Warner Bros. Animation',i:27.67},
      {n:'Tangles',s:'IFC',i:89.46},
      {n:'Ray Gunn',s:'Netflix',i:52.67}
    ]},
    trilha:{upd:'2026-12-05',rows:[
      {n:'Devoradores de Estrelas',s:'Daniel Pemberton',i:96.23},
      {n:'A Odisseia',s:'Ludwig Göransson',i:98.34},
      {n:'Duna: Parte Três',s:'Hans Zimmer',i:92.76},
      {n:'A Bola Preta',s:'Raül Refree',i:98.04},
      {n:'Disclosure Day',s:'John Williams',i:62.14},
      {n:'Behemoth!',s:'Nove compositores, entre eles Michael Giacchino',i:35.14}
    ]},
    song:{upd:'2026-12-05',rows:[
      {n:'La Nieve',s:'A Bola Preta',i:98.35},
      {n:'I Knew It, I Knew You',s:'Toy Story 5',i:97.89},
      {n:"This City May Have Chewed Me Up (But It Hasn't Spit Me Out)",s:'A Grande Estreia',i:96.54},
      {n:"When I'm Home",s:'A Odisseia',i:87.07},
      {n:'Runway',s:'O Diabo Veste Prada 2',i:71.43},
      {n:'The Better Part of Bravery',s:'Wildwood',i:41.80}
    ]}
  }
};

/* Oscar na carreira: [indicações, vitórias, observação]. Conta todas as categorias competitivas, até o Oscar de 2026.
   O painel (/admin, aba Fotos) salva por cima destes números. */
const CARREIRA={
  'Christopher Nolan':[8,2],'Martin McDonagh':[7,1],'Denis Villeneuve':[4,0],'Ryusuke Hamaguchi':[2,0],
  'Phil Lord':[2,1],'Christopher Miller':[2,1],'Jesse Eisenberg':[2,0],'Olivia Wilde':[0,0],'Curry Barker':[0,0],
  'Nathan Fielder':[0,0],'Lance Oppenheim':[0,0],'Javier Calvo':[0,0],'Javier Ambrossi':[0,0],
  'Matt Damon':[5,1],'John Malkovich':[2,0],'Tom Cruise':[4,0,'Oscar honorário em 2025'],'Ryan Gosling':[3,0],
  'Andrew Scott':[0,0],'Robert Pattinson':[0,0],'Pedro Pascal':[0,0],'John Turturro':[0,0],'Mahershala Ali':[2,2],
  'Seth Rogen':[0,0],'Anthony Ippolito':[0,0],
  'Julianne Moore':[5,1],'Jessica Lange':[6,2],'Olivia Colman':[3,1],'Sandra Hüller':[1,0],'Emily Blunt':[1,0],
  'Zendaya':[0,0],'Inde Navarrette':[0,0],'Ruth Madeley':[0,0],'Jeon Do-yeon':[0,0],'Virginie Efira':[0,0],
  'Paul Giamatti':[2,0],'Edward Norton':[4,0],'Sam Rockwell':[2,1],'Andrew Garfield':[2,0],'Colman Domingo':[2,0],
  'John Leguizamo':[0,0],'Guitarricadelafuente':[0,0],
  'Anne Hathaway':[2,1],'Penélope Cruz':[4,1],'Amanda Seyfried':[1,0],'Samantha Morton':[2,0],
  'Tao Okamoto':[0,0],"Kate O'Flynn":[0,0]
};

/* Indicados oficiais. Quando uma premiação tem lista aqui, a aba dela passa a mostrar os indicados de verdade.
   Cada linha: [nome, detalhe]. Fontes: Critics Choice Association (4/dez/2026) e Globo de Ouro (7/dez/2026). */
const OFICIAIS={
  cc:{
    anunciado:'2026-12-04',
    filme:[['Duna: Parte Três','Denis Villeneuve'],['Elsinore','Simon Stone'],['I Play Rocky','Peter Farrelly'],['O Convite','Olivia Wilde'],['La Bola Negra','Javier Calvo e Javier Ambrossi'],['A Odisseia','Christopher Nolan'],['Possible Love','Lee Chang-dong'],['Devoradores de Estrelas','Phil Lord e Christopher Miller'],['Wild Horse Nine','Martin McDonagh'],['Tudo Pode Ser Visto','Nathan Fielder e Lance Oppenheim']],
    direcao:[['Javier Calvo e Javier Ambrossi','A Bola Preta'],['Nathan Fielder e Lance Oppenheim','Tudo Pode Ser Visto'],['Martin McDonagh','Wild Horse Nine'],['Christopher Nolan','A Odisseia'],['Denis Villeneuve','Duna: Parte Três'],['Olivia Wilde','O Convite']],
    ator:[['Matt Damon','A Odisseia'],['Ryan Gosling','Devoradores de Estrelas'],['Anthony Ippolito','I Play Rocky'],['John Malkovich','Wild Horse Nine'],['Andrew Scott','Elsinore'],['John Turturro','O Último Batedor de Carteiras']],
    atriz:[['Emily Blunt','Disclosure Day'],['Sandra Hüller','Rose'],['Jeon Do-yeon','Possible Love'],['Julianne Moore','A Grande Estreia'],['Inde Navarrette','Obsessão'],['Olivia Wilde','O Convite']],
    coator:[['Andrew Garfield','Artificial'],['Paul Giamatti','A Grande Estreia'],['Guitarricadelafuente','A Bola Preta'],['John Leguizamo','A Odisseia'],['Robert Pattinson','A Odisseia'],['Sam Rockwell','Wild Horse Nine']],
    coatriz:[['Penélope Cruz','O Convite'],['Anne Hathaway','A Odisseia'],['Samantha Morton','A Odisseia'],['Tao Okamoto','All of a Sudden'],['Sophie Okonedo','Mouse'],['Amanda Seyfried','Tudo Pode Ser Visto']],
    rorig:[['Obsessão','Curry Barker'],['A Grande Estreia','Jesse Eisenberg'],['Club Kid','Jordan Firstman'],['I Play Rocky','Peter Gamble'],['Wild Horse Nine','Martin McDonagh'],['Artificial','Simon Rich']],
    radap:[['A Bola Preta','Javier Calvo, Javier Ambrossi e Alberto Conejero'],['Devoradores de Estrelas','Drew Goddard'],['All of a Sudden','Ryusuke Hamaguchi e Léa Le Dimna'],['O Convite','Will McCormack e Rashida Jones'],['A Odisseia','Christopher Nolan'],['Duna: Parte Três','Denis Villeneuve e Brian K. Vaughan']],
    elenco:[['Being Heumann','Bernard Telsey e Adam Caldwell'],['Club Kid','Carmen Cuba'],['I Play Rocky','Rick Montgomery'],['A Bola Preta','Eva Leira e Yolanda Serrano'],['A Odisseia','John Papsidera'],['Wild Horse Nine','Sarah Halley Finn']],
    jovem:[['Reggie Absolom','Club Kid'],['Vanessa Ceban','Fjord'],['Katherine Mallen Kupferer','Mouse'],['Mason Reeves','Josephine'],['Alexa Swinton','Behemoth!'],['Juliano Valdi','Michael']],
    foto:[['Digger','Emmanuel Lubezki'],['Duna: Parte Três','Linus Sandgren'],['A Bola Preta','Gris Jordana'],['A Odisseia','Hoyte van Hoytema'],['Devoradores de Estrelas','Greig Fraser'],['Wildwood','Caleb Deschanel']],
    prod:[['Backrooms','Danny Vermette e Trevor Johnston'],['Digger','Dennis Gassner, Richard L. Johnson e Anna Pinnock'],['Duna: Parte Três','Patrice Vermette e Shane Vieau'],['A Odisseia','Ruth De Jong e Larry Dias'],['Devoradores de Estrelas','Charles Wood e John Bush'],['Wildwood','Nelson Lowry, Nick Mariana e Nikki Woolsey']],
    montagem:[['Duna: Parte Três','Joe Walker'],['A Bola Preta','Alberto Gutiérrez'],['Obsessão','Curry Barker'],['A Odisseia','Jennifer Lame'],['Devoradores de Estrelas','Joel Negron'],['Tudo Pode Ser Visto','Adam Locke-Norton']],
    figurino:[['Duna: Parte Três','Jacqueline West'],['I Love Boosters','Shirley Kurata'],['A Bola Preta','Ana López Cobos'],['A Odisseia','Ellen Mirojnick'],['Wicker','András Dániel Tóth e Attila Godena-Juhász'],['Wuthering Heights','Jacqueline Durran']],
    make:[['28 Years Later: The Bone Temple','Flora Moody e John Nolan'],['Digger','Kazu Hiro e Alessandro Bertolazzi'],['Duna: Parte Três','Heike Merker, Love Larson e Eva von Bahr'],['Michael','Bill Corso, Carla Joi Farmer e Christien Tinsley'],['A Odisseia',"Luisa Abel, Gloria Casny, Conor O'Sullivan e Rox Hodenfield"],['Wicker','Joe Dunckley e Sarah Rubano']],
    vfx:[['Coyote vs. Acme','Equipe de efeitos visuais'],['Duna: Parte Três','Paul Lambert, Mag Sarnowska, Eric Barba e Gerd Nefzer'],['Godzilla Minus Zero','Takayuki Ueki, Eisin Okubo, Takashi Yamazaki e Tatsuji Nojima'],['A Odisseia','Andrew Jackson, Andrew Lockley, Giacomo Mineo e Scott R. Fisher'],['Devoradores de Estrelas','Paul Lambert, Mag Sarnowska, Neal Scanlan e Chris Corbould'],['Wildwood','Eric Wachtman e Joe Beckley']],
    dubles:[['Duna: Parte Três','Lee Morrison e Roger Yuan'],['The Furious','Kensuke Sonomura'],['Cliff Booth','Dave Macomber'],['Godzilla Minus Zero','Equipe de dublês'],['A Odisseia','George Cottle, Colin Follenweider e Marlow Warrington-Mattei'],['Spider-Man: Brand New Day','Christopher Clark Cowan, Marlow Warrington-Mattei, Leonard Woodcock e Peng Zhang']],
    anim:[['Coyote vs. Acme','Ketchup Entertainment'],['Hoppers','Pixar'],['Ray Gunn','Netflix'],['Tangles','IFC'],['Toy Story 5','Pixar'],['Wildwood','Laika']],
    comedia:[['Club Kid','A24'],['Coyote vs. Acme','Ketchup Entertainment'],['A Grande Estreia','A24'],['O Convite','A24'],['The Sheep Detectives','Amazon MGM'],['Wild Horse Nine','Searchlight']],
    intl:[['All of a Sudden','Japão'],['A Terra do Meu Pai','Polônia'],['Fjord','Romênia'],['A Bola Preta','Espanha'],['Minotaur','França'],['Possible Love','Coreia do Sul']],
    song:[['Your God Is Sleeping','Behemoth!'],["This City May Have Chewed Me Up (But It Hasn't Spit Me Out)",'A Grande Estreia'],['La Nieve','A Bola Preta'],["When I'm Home",'A Odisseia'],['How to Write a Song Without You','Power Ballad'],['I Knew It, I Knew You','Toy Story 5']],
    trilha:[['Behemoth!','Nove compositores, entre eles Michael Giacchino'],['Godzilla Minus Zero','Naoki Sato'],['A Bola Preta','Raül Refree'],['A Odisseia','Ludwig Göransson'],['Devoradores de Estrelas','Daniel Pemberton'],['Tudo Pode Ser Visto','Ari Balouzian']],
    som:[['Behemoth!','David Acord, Margit Pfeiffer e equipe'],['Duna: Parte Três','Gareth John, Richard King e equipe'],['Godzilla Minus Zero','Natsuko Inoue e Hisafumi Takeuchi'],['A Odisseia',"Willie Burton, Craig Henighan, Gary A. Rizzo e Kevin O'Connell"],['Devoradores de Estrelas','Erik Aadahl, Ethan Van der Ryn e equipe'],['Tuner','Johnnie Burn']]
  },
  /* Globo de Ouro: lista oficial de 7/dez/2026 */
  gg:{
    anunciado:'2026-12-07',
    gdrama:[['All of a Sudden','Ryusuke Hamaguchi'],['Club Kid','Jordan Firstman'],['Fjord','Cristian Mungiu'],['A Bola Preta','Javier Calvo e Javier Ambrossi'],['A Odisseia','Christopher Nolan'],['Possible Love','Lee Chang-dong']],
    gcom:[['A Grande Estreia','Jesse Eisenberg'],['I Play Rocky','Peter Farrelly'],['O Convite','Olivia Wilde'],['Obsessão','Curry Barker'],['Devoradores de Estrelas','Phil Lord e Christopher Miller'],['Wild Horse Nine','Martin McDonagh']],
    direcao:[['Javier Calvo e Javier Ambrossi','A Bola Preta'],['Jesse Eisenberg','A Grande Estreia'],['Alejandro G. Iñárritu','Digger'],['Martin McDonagh','Wild Horse Nine'],['Christopher Nolan','A Odisseia'],['Olivia Wilde','O Convite']],
    ator_drama:[['Matt Damon','A Odisseia'],['Pedro Pascal','Behemoth!'],['Robert Pattinson','Primetime'],['Andrew Scott','Elsinore'],['Sebastian Stan','Fjord'],['John Turturro','O Último Batedor de Carteiras']],
    atriz_drama:[['Emily Blunt','Disclosure Day'],['Jeon Do-yeon','Possible Love'],['Virginie Efira','All of a Sudden'],['Sandra Hüller','Rose'],['Renate Reinsve','Fjord'],['Léa Seydoux','Gentle Monster']],
    ator_com:[['Yura Borisov','Artificial'],['Tom Cruise','Digger'],['Ryan Gosling','Devoradores de Estrelas'],['Anthony Ippolito','I Play Rocky'],['John Malkovich','Wild Horse Nine'],['Seth Rogen','O Convite']],
    atriz_com:[['Olivia Colman','Wicker'],['Hannah Einbinder','Teenage Sex and Death at Camp Miasma'],['Julianne Moore','A Grande Estreia'],['Inde Navarrette','Obsessão'],['Olivia Wilde','O Convite'],['Zendaya','The Drama']],
    coator:[['Andrew Garfield','Artificial'],['Paul Giamatti','A Grande Estreia'],['Guitarricadelafuente','A Bola Preta'],['John Leguizamo','A Odisseia'],['Edward Norton','O Convite'],['Sam Rockwell','Wild Horse Nine']],
    coatriz:[['Penélope Cruz','O Convite'],['Anne Hathaway','A Odisseia'],['Sandra Hüller','A Terra do Meu Pai'],['Samantha Morton','A Odisseia'],["Kate O'Flynn",'Tender Loving Care'],['Tao Okamoto','All of a Sudden']],
    roteiro:[['A Bola Preta','Javier Calvo, Javier Ambrossi e Alberto Conejero'],['Possible Love','Lee Chang-dong e Oh Jung-mi'],['A Grande Estreia','Jesse Eisenberg'],['All of a Sudden','Ryusuke Hamaguchi'],['O Convite','Will McCormack e Rashida Jones'],['Wild Horse Nine','Martin McDonagh']],
    intl:[['All of a Sudden','França'],['A Terra do Meu Pai','Polônia'],['Fjord','França, Noruega e Romênia'],['A Bola Preta','Espanha'],['Minotaur','França'],['Possible Love','Coreia do Sul']],
    anim:[['Coyote vs. Acme','Ketchup Entertainment'],['Iron Boy','Sony Pictures Classics'],['Ray Gunn','Netflix'],['Tangles','IFC'],['Toy Story 5','Pixar'],['Wildwood','Laika']],
    trilha:[['Artificial','Damon Albarn'],['Behemoth!','The Behemoth! Collective'],['A Odisseia','Ludwig Göransson'],['Devoradores de Estrelas','Daniel Pemberton'],['A Bola Preta','Raül Refree'],['Duna: Parte Três','Hans Zimmer']],
    song:[['I Knew It, I Knew You','Toy Story 5'],['La Nieve','A Bola Preta'],['The Better Part of Bravery','Wildwood'],["This City May Have Chewed Me Up (But It Hasn't Spit Me Out)",'A Grande Estreia'],["When I'm Home",'A Odisseia'],['Your God Is Sleeping','Behemoth!']],
    bilheteria:[['Backrooms','Kane Parsons'],['Godzilla Minus Zero','Takashi Yamazaki'],['Michael','Antoine Fuqua'],['Obsessão','Curry Barker'],['A Odisseia','Christopher Nolan'],['Spider-Man: Brand New Day','Destin Daniel Cretton'],['Toy Story 5','Pixar'],['Tudo Pode Ser Visto','Nathan Fielder e Lance Oppenheim']]
  }
};

/* O que eu tinha cravado antes do anúncio: os que estavam dentro das vagas na véspera. Serve pra contar os acertos.
   foraDaConta: categorias em que eu não dei porcentagem pra todas as vagas. */
const PREVISTOS={
  cc:{
    foraDaConta:['elenco'],
    filme:[['A Odisseia'],['Tudo Pode Ser Visto'],['La Bola Negra'],['O Convite'],['Wild Horse Nine'],['Duna: Parte Três'],['Devoradores de Estrelas'],['A Estreia'],['Artificial'],['Obsessão']],
    direcao:[['Christopher Nolan','A Odisseia'],['Nathan Fielder e Lance Oppenheim','Tudo Pode Ser Visto'],['Javier Calvo e Javier Ambrossi','A Bola Preta'],['Olivia Wilde','O Convite'],['Denis Villeneuve','Duna: Parte Três'],['Phil Lord, Christopher Miller','Devoradores de Estrelas']],
    ator:[['John Malkovich','Wild Horse Nine'],['Matt Damon','A Odisseia'],['Andrew Scott','Elsinore'],['Ryan Gosling','Devoradores de Estrelas'],['Anthony Ippolito','I Play Rocky'],['Tom Cruise','Digger']],
    atriz:[['Julianne Moore','A Grande Estreia'],['Inde Navarrette','Obsessão'],['Olivia Wilde','O Convite'],['Ruth Madeley','A Arte de Ser Heumann'],['Jeon Do-yeon','Possible Love'],['Emily Blunt','Disclosure Day']],
    coator:[['Andrew Garfield','Artificial'],['Paul Giamatti','A Grande Estreia'],['Edward Norton','O Convite'],['Sam Rockwell','Wild Horse Nine'],['Guitarricadelafuente','A Bola Preta'],['Robert Pattinson','A Odisseia']],
    coatriz:[['Anne Hathaway','A Odisseia'],['Penélope Cruz','O Convite'],['Samantha Morton','A Odisseia'],['Amanda Seyfried','Tudo Pode Ser Visto'],['Sandra Hüller','Devoradores de Estrelas'],['Penélope Cruz','A Bola Preta']],
    rorig:[['Wild Horse Nine'],['A Grande Estreia'],['Obsessão'],['Artificial'],['Club Kid'],['I Play Rocky']],
    radap:[['O Convite'],['A Odisseia'],['A Bola Preta'],['Devoradores de Estrelas'],['All of a Sudden'],['Duna: Parte Três']],
    elenco:[['A Odisseia'],['A Bola Preta'],['Wild Horse Nine'],['I Play Rocky']]
  },
  /* Globo de Ouro: meus 6 em cada categoria, como estavam em 5/dez. Bilheteria eu não cotei. */
  gg:{
    gdrama:[['A Odisseia'],['A Bola Preta'],['Duna: Parte Três'],['All of a Sudden'],['Elsinore'],['Possible Love']],
    gcom:[['O Convite'],['A Grande Estreia'],['Wild Horse Nine'],['Devoradores de Estrelas'],['Obsessão'],['Artificial']],
    direcao:[['Christopher Nolan','A Odisseia'],['Javier Calvo e Javier Ambrossi','A Bola Preta'],['Olivia Wilde','O Convite'],['Martin McDonagh','Wild Horse Nine'],['Denis Villeneuve','Duna: Parte Três'],['Phil Lord e Christopher Miller','Devoradores de Estrelas']],
    ator_drama:[['Andrew Scott','Elsinore'],['Matt Damon','A Odisseia'],['Robert Pattinson','Primetime'],['John Turturro','O Último Batedor de Carteiras'],['Pedro Pascal','Behemoth!'],['Jaafar Jackson','Michael']],
    atriz_drama:[['Sandra Hüller','Rose'],['Virginie Efira','All of a Sudden'],['Ruth Madeley','Being Heumann'],['Renate Reinsve','Fjord'],['Jeon Do-yeon','Possible Love'],['Emily Blunt','Disclosure Day']],
    ator_com:[['John Malkovich','Wild Horse Nine'],['Ryan Gosling','Devoradores de Estrelas'],['Seth Rogen','O Convite'],['Anthony Ippolito','I Play Rocky'],['Tom Cruise','Digger'],['Brad Pitt','Cliff Booth']],
    atriz_com:[['Julianne Moore','A Grande Estreia'],['Olivia Wilde','O Convite'],['Inde Navarrette','Obsessão'],['Olivia Colman','Wicker'],['Zendaya','The Drama'],['Marion Bailey','Tender Loving Care']],
    coator:[['Andrew Garfield','Artificial'],['Paul Giamatti','A Grande Estreia'],['Sam Rockwell','Wild Horse Nine'],['Guitarricadelafuente','A Bola Preta'],['John Leguizamo','A Odisseia'],['Edward Norton','O Convite']],
    coatriz:[['Penélope Cruz','O Convite'],['Samantha Morton','A Odisseia'],['Anne Hathaway','A Odisseia'],['Tao Okamoto','All of a Sudden'],['Olivia Colman','Elsinore'],['Sandra Hüller','Devoradores de Estrelas']],
    roteiro:[['O Convite'],['Wild Horse Nine'],['A Bola Preta'],['A Grande Estreia'],['A Odisseia'],['Devoradores de Estrelas']],
    intl:[['A Bola Preta'],['All of a Sudden'],['Possible Love'],['Fjord'],['A Terra do Meu Pai'],['Rose']],
    anim:[['Wildwood'],['Toy Story 5'],['Hoppers'],['Coyote vs. Acme'],['Tangles'],['Ray Gunn']],
    trilha:[['Devoradores de Estrelas'],['A Odisseia'],['Duna: Parte Três'],['A Bola Preta'],['Disclosure Day'],['Behemoth!']],
    song:[['La Nieve','A Bola Preta'],['I Knew It, I Knew You','Toy Story 5'],["This City May Have Chewed Me Up (But It Hasn't Spit Me Out)",'A Grande Estreia'],["When I'm Home",'A Odisseia'],['Runway','O Diabo Veste Prada 2'],['The Better Part of Bravery','Wildwood']]
  }
};

/* Carreira: indicada a Atriz Coadjuvante por Hotel Ruanda (2005) */
CARREIRA['Sophie Okonedo']=[1,0];
/* Carreira: Renate Reinsve foi indicada a Atriz por Valor Sentimental (2026) */
Object.assign(CARREIRA,{'Renate Reinsve':[1,0],'Jaafar Jackson':[0,0],'Marion Bailey':[0,0]});
