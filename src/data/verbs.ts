import type { Verb, Difficulty } from "../types"

function reg(
  base: string,
  translation: string,
  difficulty: Difficulty,
  exampleSentences: string[],
  overrides?: Partial<Pick<Verb, "past" | "pastParticiple" | "ingForm" | "thirdPerson">>
): Verb {
  const vowels = "aeiou"
  const endsInConsonantY = base.endsWith("y") && base.length >= 2 && !vowels.includes(base[base.length - 2])

  let past: string
  if (base.endsWith("e")) {
    past = base + "d"
  } else if (endsInConsonantY) {
    past = base.slice(0, -1) + "ied"
  } else {
    past = base + "ed"
  }

  let ingForm: string
  if (base.endsWith("ie")) {
    ingForm = base.slice(0, -2) + "ying"
  } else if (base.endsWith("e") && !base.endsWith("ee") && !base.endsWith("oe")) {
    ingForm = base.slice(0, -1) + "ing"
  } else {
    ingForm = base + "ing"
  }

  let thirdPerson: string
  if (/([sxz]|[cs]h)$/.test(base) || base.endsWith("o")) {
    thirdPerson = base + "es"
  } else if (endsInConsonantY) {
    thirdPerson = base.slice(0, -1) + "ies"
  } else {
    thirdPerson = base + "s"
  }

  const finalPast = overrides?.past ?? past

  return {
    id: base,
    base,
    past: finalPast,
    pastParticiple: overrides?.pastParticiple ?? finalPast,
    ingForm: overrides?.ingForm ?? ingForm,
    thirdPerson: overrides?.thirdPerson ?? thirdPerson,
    translation,
    difficulty,
    exampleSentences,
  }
}

const IRREGULAR_VERBS: Verb[] = [
  { id: "be", base: "be", past: "was/were", pastParticiple: "been", ingForm: "being", thirdPerson: "is", translation: "ser/estar", difficulty: "easy", exampleSentences: ["I am happy today.", "They were at home yesterday."] },
  { id: "have", base: "have", past: "had", pastParticiple: "had", ingForm: "having", thirdPerson: "has", translation: "tener", difficulty: "easy", exampleSentences: ["I have two brothers.", "She had a great time at the party."] },
  { id: "do", base: "do", past: "did", pastParticiple: "done", ingForm: "doing", thirdPerson: "does", translation: "hacer", difficulty: "easy", exampleSentences: ["I do my homework every day.", "He did the dishes last night."] },
  { id: "say", base: "say", past: "said", pastParticiple: "said", ingForm: "saying", thirdPerson: "says", translation: "decir", difficulty: "easy", exampleSentences: ["She always says hello.", "He said sorry to me."] },
  { id: "go", base: "go", past: "went", pastParticiple: "gone", ingForm: "going", thirdPerson: "goes", translation: "ir", difficulty: "easy", exampleSentences: ["I go to school by bus.", "We went to the beach last summer."] },
  { id: "get", base: "get", past: "got", pastParticiple: "gotten", ingForm: "getting", thirdPerson: "gets", translation: "obtener/conseguir", difficulty: "easy", exampleSentences: ["I get up at seven.", "She got a new job."] },
  { id: "make", base: "make", past: "made", pastParticiple: "made", ingForm: "making", thirdPerson: "makes", translation: "hacer/fabricar", difficulty: "easy", exampleSentences: ["We make dinner together.", "He made a mistake."] },
  { id: "know", base: "know", past: "knew", pastParticiple: "known", ingForm: "knowing", thirdPerson: "knows", translation: "saber/conocer", difficulty: "easy", exampleSentences: ["I know the answer.", "She knew him from school."] },
  { id: "think", base: "think", past: "thought", pastParticiple: "thought", ingForm: "thinking", thirdPerson: "thinks", translation: "pensar", difficulty: "medium", exampleSentences: ["I think it's a good idea.", "He thought about the problem all night."] },
  { id: "take", base: "take", past: "took", pastParticiple: "taken", ingForm: "taking", thirdPerson: "takes", translation: "tomar", difficulty: "easy", exampleSentences: ["I take the bus every morning.", "She took a photo of the sunset."] },
  { id: "see", base: "see", past: "saw", pastParticiple: "seen", ingForm: "seeing", thirdPerson: "sees", translation: "ver", difficulty: "easy", exampleSentences: ["I see a bird in the tree.", "We saw a movie last night."] },
  { id: "come", base: "come", past: "came", pastParticiple: "come", ingForm: "coming", thirdPerson: "comes", translation: "venir", difficulty: "easy", exampleSentences: ["Please come here.", "She came to the party late."] },
  { id: "give", base: "give", past: "gave", pastParticiple: "given", ingForm: "giving", thirdPerson: "gives", translation: "dar", difficulty: "easy", exampleSentences: ["I give my sister a gift every year.", "He gave me some advice."] },
  { id: "find", base: "find", past: "found", pastParticiple: "found", ingForm: "finding", thirdPerson: "finds", translation: "encontrar", difficulty: "medium", exampleSentences: ["I can't find my keys.", "She found a wallet on the street."] },
  { id: "tell", base: "tell", past: "told", pastParticiple: "told", ingForm: "telling", thirdPerson: "tells", translation: "decir/contar", difficulty: "medium", exampleSentences: ["Tell me the truth.", "He told a funny story."] },
  { id: "feel", base: "feel", past: "felt", pastParticiple: "felt", ingForm: "feeling", thirdPerson: "feels", translation: "sentir", difficulty: "medium", exampleSentences: ["I feel tired today.", "She felt happy about the news."] },
  { id: "leave", base: "leave", past: "left", pastParticiple: "left", ingForm: "leaving", thirdPerson: "leaves", translation: "dejar/irse", difficulty: "medium", exampleSentences: ["I leave home at eight.", "They left early yesterday."] },
  { id: "put", base: "put", past: "put", pastParticiple: "put", ingForm: "putting", thirdPerson: "puts", translation: "poner", difficulty: "medium", exampleSentences: ["I put the book on the table.", "She put the keys in her bag."] },
  { id: "bring", base: "bring", past: "brought", pastParticiple: "brought", ingForm: "bringing", thirdPerson: "brings", translation: "traer", difficulty: "medium", exampleSentences: ["Please bring your notebook.", "He brought food for everyone."] },
  { id: "begin", base: "begin", past: "began", pastParticiple: "begun", ingForm: "beginning", thirdPerson: "begins", translation: "comenzar", difficulty: "medium", exampleSentences: ["The class begins at nine.", "The movie began late."] },
  { id: "keep", base: "keep", past: "kept", pastParticiple: "kept", ingForm: "keeping", thirdPerson: "keeps", translation: "mantener/guardar", difficulty: "medium", exampleSentences: ["I keep my promises.", "She kept the secret."] },
  { id: "hold", base: "hold", past: "held", pastParticiple: "held", ingForm: "holding", thirdPerson: "holds", translation: "sostener", difficulty: "medium", exampleSentences: ["Hold my hand.", "He held the door open."] },
  { id: "write", base: "write", past: "wrote", pastParticiple: "written", ingForm: "writing", thirdPerson: "writes", translation: "escribir", difficulty: "medium", exampleSentences: ["I write in my journal every night.", "She wrote a letter to her friend."] },
  { id: "stand", base: "stand", past: "stood", pastParticiple: "stood", ingForm: "standing", thirdPerson: "stands", translation: "pararse/estar de pie", difficulty: "medium", exampleSentences: ["Please stand up.", "They stood in line for an hour."] },
  { id: "hear", base: "hear", past: "heard", pastParticiple: "heard", ingForm: "hearing", thirdPerson: "hears", translation: "oír", difficulty: "medium", exampleSentences: ["I hear music next door.", "She heard a strange noise."] },
  { id: "let", base: "let", past: "let", pastParticiple: "let", ingForm: "letting", thirdPerson: "lets", translation: "dejar/permitir", difficulty: "medium", exampleSentences: ["Let me help you.", "He let the dog out."] },
  { id: "mean", base: "mean", past: "meant", pastParticiple: "meant", ingForm: "meaning", thirdPerson: "means", translation: "significar", difficulty: "hard", exampleSentences: ["What does this word mean?", "She meant no harm."] },
  { id: "set", base: "set", past: "set", pastParticiple: "set", ingForm: "setting", thirdPerson: "sets", translation: "poner/establecer", difficulty: "medium", exampleSentences: ["I set the table for dinner.", "He set a new record."] },
  { id: "meet", base: "meet", past: "met", pastParticiple: "met", ingForm: "meeting", thirdPerson: "meets", translation: "conocer/reunirse", difficulty: "medium", exampleSentences: ["Nice to meet you.", "We met at a conference."] },
  { id: "run", base: "run", past: "ran", pastParticiple: "run", ingForm: "running", thirdPerson: "runs", translation: "correr", difficulty: "easy", exampleSentences: ["I run every morning.", "She ran to catch the bus."] },
  { id: "pay", base: "pay", past: "paid", pastParticiple: "paid", ingForm: "paying", thirdPerson: "pays", translation: "pagar", difficulty: "medium", exampleSentences: ["I pay my bills online.", "He paid for dinner."] },
  { id: "sit", base: "sit", past: "sat", pastParticiple: "sat", ingForm: "sitting", thirdPerson: "sits", translation: "sentarse", difficulty: "easy", exampleSentences: ["Please sit down.", "They sat by the window."] },
  { id: "speak", base: "speak", past: "spoke", pastParticiple: "spoken", ingForm: "speaking", thirdPerson: "speaks", translation: "hablar", difficulty: "medium", exampleSentences: ["I speak two languages.", "She spoke to the manager."] },
  { id: "lead", base: "lead", past: "led", pastParticiple: "led", ingForm: "leading", thirdPerson: "leads", translation: "liderar/guiar", difficulty: "hard", exampleSentences: ["She likes to lead the team.", "He led the group to safety."] },
  { id: "read", base: "read", past: "read", pastParticiple: "read", ingForm: "reading", thirdPerson: "reads", translation: "leer", difficulty: "easy", exampleSentences: ["I read a book every week.", "She read the news this morning."] },
  { id: "grow", base: "grow", past: "grew", pastParticiple: "grown", ingForm: "growing", thirdPerson: "grows", translation: "crecer", difficulty: "medium", exampleSentences: ["Plants grow in the sun.", "He grew three inches last year."] },
  { id: "lose", base: "lose", past: "lost", pastParticiple: "lost", ingForm: "losing", thirdPerson: "loses", translation: "perder", difficulty: "medium", exampleSentences: ["I never lose my keys.", "They lost the game."] },
  { id: "fall", base: "fall", past: "fell", pastParticiple: "fallen", ingForm: "falling", thirdPerson: "falls", translation: "caer", difficulty: "medium", exampleSentences: ["Leaves fall in autumn.", "He fell off his bike."] },
  { id: "send", base: "send", past: "sent", pastParticiple: "sent", ingForm: "sending", thirdPerson: "sends", translation: "enviar", difficulty: "medium", exampleSentences: ["I send emails every day.", "She sent me a message."] },
  { id: "build", base: "build", past: "built", pastParticiple: "built", ingForm: "building", thirdPerson: "builds", translation: "construir", difficulty: "medium", exampleSentences: ["They build houses.", "He built a treehouse."] },
  { id: "understand", base: "understand", past: "understood", pastParticiple: "understood", ingForm: "understanding", thirdPerson: "understands", translation: "entender", difficulty: "hard", exampleSentences: ["I understand the lesson.", "She understood the problem quickly."] },
  { id: "draw", base: "draw", past: "drew", pastParticiple: "drawn", ingForm: "drawing", thirdPerson: "draws", translation: "dibujar", difficulty: "medium", exampleSentences: ["I draw every weekend.", "He drew a map for us."] },
  { id: "break", base: "break", past: "broke", pastParticiple: "broken", ingForm: "breaking", thirdPerson: "breaks", translation: "romper", difficulty: "medium", exampleSentences: ["Don't break the glass.", "She broke her arm."] },
  { id: "spend", base: "spend", past: "spent", pastParticiple: "spent", ingForm: "spending", thirdPerson: "spends", translation: "gastar/pasar tiempo", difficulty: "medium", exampleSentences: ["I spend too much money.", "We spent the weekend at the lake."] },
  { id: "cut", base: "cut", past: "cut", pastParticiple: "cut", ingForm: "cutting", thirdPerson: "cuts", translation: "cortar", difficulty: "easy", exampleSentences: ["I cut the paper carefully.", "She cut her finger."] },
  { id: "rise", base: "rise", past: "rose", pastParticiple: "risen", ingForm: "rising", thirdPerson: "rises", translation: "subir/levantarse", difficulty: "hard", exampleSentences: ["The sun rises in the east.", "Prices rose last month."] },
  { id: "drive", base: "drive", past: "drove", pastParticiple: "driven", ingForm: "driving", thirdPerson: "drives", translation: "conducir", difficulty: "medium", exampleSentences: ["I drive to work.", "She drove to the mountains."] },
  { id: "buy", base: "buy", past: "bought", pastParticiple: "bought", ingForm: "buying", thirdPerson: "buys", translation: "comprar", difficulty: "easy", exampleSentences: ["I buy groceries every week.", "He bought a new phone."] },
  { id: "wear", base: "wear", past: "wore", pastParticiple: "worn", ingForm: "wearing", thirdPerson: "wears", translation: "usar/vestir", difficulty: "medium", exampleSentences: ["I wear a jacket in winter.", "She wore a blue dress."] },
  { id: "choose", base: "choose", past: "chose", pastParticiple: "chosen", ingForm: "choosing", thirdPerson: "chooses", translation: "elegir", difficulty: "medium", exampleSentences: ["I choose my words carefully.", "He chose the red one."] },
  { id: "eat", base: "eat", past: "ate", pastParticiple: "eaten", ingForm: "eating", thirdPerson: "eats", translation: "comer", difficulty: "easy", exampleSentences: ["I eat breakfast at seven.", "They ate dinner together."] },
  { id: "teach", base: "teach", past: "taught", pastParticiple: "taught", ingForm: "teaching", thirdPerson: "teaches", translation: "enseñar", difficulty: "medium", exampleSentences: ["She teaches English.", "He taught me how to swim."] },
  { id: "sell", base: "sell", past: "sold", pastParticiple: "sold", ingForm: "selling", thirdPerson: "sells", translation: "vender", difficulty: "medium", exampleSentences: ["They sell fruit at the market.", "She sold her old car."] },
  { id: "catch", base: "catch", past: "caught", pastParticiple: "caught", ingForm: "catching", thirdPerson: "catches", translation: "atrapar", difficulty: "medium", exampleSentences: ["I catch the train at nine.", "He caught the ball."] },
  { id: "fight", base: "fight", past: "fought", pastParticiple: "fought", ingForm: "fighting", thirdPerson: "fights", translation: "pelear", difficulty: "hard", exampleSentences: ["They fight over small things.", "He fought bravely."] },
  { id: "win", base: "win", past: "won", pastParticiple: "won", ingForm: "winning", thirdPerson: "wins", translation: "ganar", difficulty: "easy", exampleSentences: ["Our team always wins.", "She won the competition."] },
  { id: "sleep", base: "sleep", past: "slept", pastParticiple: "slept", ingForm: "sleeping", thirdPerson: "sleeps", translation: "dormir", difficulty: "easy", exampleSentences: ["I sleep eight hours a night.", "The baby slept all afternoon."] },
  { id: "swim", base: "swim", past: "swam", pastParticiple: "swum", ingForm: "swimming", thirdPerson: "swims", translation: "nadar", difficulty: "medium", exampleSentences: ["I swim every summer.", "She swam across the lake."] },
  { id: "fly", base: "fly", past: "flew", pastParticiple: "flown", ingForm: "flying", thirdPerson: "flies", translation: "volar", difficulty: "medium", exampleSentences: ["Birds fly south in winter.", "We flew to Madrid last year."] },
  { id: "sing", base: "sing", past: "sang", pastParticiple: "sung", ingForm: "singing", thirdPerson: "sings", translation: "cantar", difficulty: "easy", exampleSentences: ["She sings in a choir.", "He sang a beautiful song."] },
  { id: "drink", base: "drink", past: "drank", pastParticiple: "drunk", ingForm: "drinking", thirdPerson: "drinks", translation: "beber", difficulty: "easy", exampleSentences: ["I drink water every day.", "He drank a cup of coffee."] },
  { id: "ride", base: "ride", past: "rode", pastParticiple: "ridden", ingForm: "riding", thirdPerson: "rides", translation: "montar/andar en", difficulty: "medium", exampleSentences: ["I ride my bike to school.", "She rode a horse for the first time."] },
  { id: "throw", base: "throw", past: "threw", pastParticiple: "thrown", ingForm: "throwing", thirdPerson: "throws", translation: "lanzar", difficulty: "medium", exampleSentences: ["He throws the ball far.", "She threw the trash away."] },
  { id: "forget", base: "forget", past: "forgot", pastParticiple: "forgotten", ingForm: "forgetting", thirdPerson: "forgets", translation: "olvidar", difficulty: "medium", exampleSentences: ["I forget names easily.", "He forgot his umbrella."] },
  { id: "shut", base: "shut", past: "shut", pastParticiple: "shut", ingForm: "shutting", thirdPerson: "shuts", translation: "cerrar", difficulty: "medium", exampleSentences: ["Please shut the door.", "She shut the window quickly."] },
]

const REGULAR_VERBS: Verb[] = [
  reg("want", "querer", "easy", ["I want a coffee.", "She wanted to go home."]),
  reg("need", "necesitar", "easy", ["I need more time.", "He needed help with his bags."]),
  reg("use", "usar", "easy", ["I use my phone a lot.", "She used a map to find the hotel."]),
  reg("work", "trabajar", "easy", ["I work from home.", "He worked all weekend."]),
  reg("play", "jugar", "easy", ["Kids play in the park.", "They played soccer yesterday."]),
  reg("look", "mirar", "easy", ["Look at the sky.", "She looked out the window."]),
  reg("like", "gustar", "easy", ["I like pizza.", "He liked the movie."]),
  reg("live", "vivir", "easy", ["I live in the city.", "They lived in Spain for years."]),
  reg("love", "amar", "easy", ["I love my family.", "She loved that song."]),
  reg("call", "llamar", "easy", ["I call my mom every Sunday.", "He called me last night."]),
  reg("ask", "preguntar", "easy", ["Can I ask a question?", "She asked for directions."]),
  reg("try", "intentar", "easy", ["I try my best.", "He tried to fix the car."]),
  reg("study", "estudiar", "easy", ["I study every evening.", "She studied for the exam."]),
  reg("help", "ayudar", "easy", ["I help my neighbors.", "He helped me carry the boxes."]),
  reg("start", "empezar", "easy", ["The movie starts at eight.", "We started the project last week."]),
  reg("stop", "detener", "easy", ["Stop the car!", "He stopped to rest."], { past: "stopped", ingForm: "stopping" }),
  reg("walk", "caminar", "easy", ["I walk to work.", "They walked along the beach."]),
  reg("talk", "hablar", "easy", ["We talk every day.", "She talked to her teacher."]),
  reg("watch", "mirar/ver", "easy", ["I watch movies on weekends.", "He watched the game last night."]),
  reg("listen", "escuchar", "easy", ["I listen to music.", "She listened carefully."]),
  reg("open", "abrir", "easy", ["Please open the door.", "He opened the box."]),
  reg("close", "cerrar", "easy", ["Close the window, please.", "She closed her eyes."]),
  reg("wait", "esperar", "easy", ["I wait for the bus every day.", "We waited an hour."]),
  reg("arrive", "llegar", "medium", ["The train arrives at noon.", "They arrived late."]),
  reg("happen", "suceder", "medium", ["Accidents happen.", "Something strange happened yesterday."]),
  reg("change", "cambiar", "medium", ["Things change fast.", "She changed her plans."]),
  reg("move", "mover/mudarse", "medium", ["We move to a new house soon.", "He moved to another city."]),
  reg("turn", "girar/voltear", "medium", ["Turn left at the corner.", "She turned around suddenly."]),
  reg("learn", "aprender", "easy", ["I learn something new every day.", "He learned to cook last year."]),
  reg("stay", "quedarse", "easy", ["I stay home on Sundays.", "They stayed at a nice hotel."]),
  reg("plan", "planear", "medium", ["We plan our trips carefully.", "She planned the whole event."], { past: "planned", ingForm: "planning" }),
  reg("carry", "cargar/llevar", "medium", ["I carry my laptop everywhere.", "He carried the heavy bag."]),
  reg("worry", "preocuparse", "medium", ["Don't worry about it.", "She worried about the test."]),
  reg("clean", "limpiar", "easy", ["I clean my room every week.", "He cleaned the kitchen."]),
  reg("decide", "decidir", "medium", ["I decide what to wear each morning.", "They decided to leave early."]),
]

export const VERBS: Verb[] = [...IRREGULAR_VERBS, ...REGULAR_VERBS]

export const VERBS_BY_ID: Record<string, Verb> = VERBS.reduce((acc, verb) => {
  acc[verb.id] = verb
  return acc
}, {} as Record<string, Verb>)

export function getVerbById(id: string): Verb | undefined {
  return VERBS_BY_ID[id]
}
