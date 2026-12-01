// Crisis-ideation detection, shared by the story composer and umbrella notes.
// Broad on purpose: a match only opens the help screen, so a false positive
// costs little and a miss costs a lot. Non-English phrases still need a check
// by fluent speakers; they are a first pass.
const EN = /(kill(ing)? myself|\bkms\b|end it all|end my life|(want|wanna|wanted) (to )?(die|be dead|disappear)|(always|really|just) wanted to die|wish i (was|were) (dead|never born)|no (reason to live|point (in )?living)|nothing to live for|don'?t want to (be here|live|exist|wake up|be alive)|better off (dead|without me)|can'?t (go on|do this anymore|take (it|this) anymore)|give up on life|self[-\s]?harm|hurt(ing)? myself|cut(ting)? myself|suicid(e|al)|hopeless)/i

const OTHER = [
  // French
  /me tuer|me suicider|envie de mourir|veux mourir|veux plus vivre|en finir avec (la|ma) vie|me faire du mal|mettre fin à mes jours/i,
  // Chinese (simplified and traditional)
  /自杀|自殺|自残|自殘|自伤|自傷|想死|不想活|活不下去|结束生命|結束生命|轻生|輕生/,
  // Spanish
  /suicid|matarme|quiero morir|quisiera morir|no quiero vivir|no quiero seguir viviendo|acabar con mi vida|hacerme daño|cortarme/i,
  // Arabic
  /انتحار|أنتحر|انتحر|أريد أن أموت|اريد ان اموت|أقتل نفسي|اقتل نفسي|أؤذي نفسي|لا أريد أن أعيش/,
  // Hindi
  /आत्महत्या|खुदकुशी|मरना चाहता|मरना चाहती|जीना नहीं चाहता|जीना नहीं चाहती|खुद को मार/,
  // Punjabi
  /ਖ਼ੁਦਕੁਸ਼ੀ|ਖੁਦਕੁਸ਼ੀ|ਆਤਮ ?ਹੱਤਿਆ|ਮਰਨਾ ਚਾਹੁੰਦਾ|ਮਰਨਾ ਚਾਹੁੰਦੀ|ਜੀਣਾ ਨਹੀਂ ਚਾਹੁੰਦ/,
  // Korean
  /자살|자해|죽고 ?싶|살고 ?싶지 ?않|살기 ?싫/,
  // Japanese
  /自殺|自傷|死にたい|消えたい|生きたくない|リストカット/,
  // Persian
  /خودکشی|خودکشي|می ?خواهم بمیرم|میخوام بمیرم|نمی ?خواهم زنده|خودم را بکشم|خودمو بکشم/,
  // Filipino
  /magpakamatay|pagpapakamatay|gusto ko(ng| nang) mamatay|ayoko nang mabuhay|ayaw ko nang mabuhay|saktan ang sarili/i,
]

export function isCrisis(text) {
  // Phones type curly apostrophes, and Persian uses zero-width joiners.
  const t = String(text || '').normalize('NFC').replace(/[‘’ʼ]/g, "'").replace(/‌/g, ' ')
  return EN.test(t) || OTHER.some((re) => re.test(t))
}
