"use strict";

// Exact question content copied from the existing QuizSpark browser catalogue.
// Keep this file synchronized when the public quiz bank is edited.
const BANK = {
 "General Knowledge":[
  ["Which is the largest ocean on Earth?","Pacific Ocean",["Atlantic Ocean","Indian Ocean","Arctic Ocean"]],
  ["How many continents are there?","7",["5","6","8"]],
  ["What is the capital city of the United States?","Washington, D.C.",["New York City","Los Angeles","Chicago"]],
  ["What is the capital of the United Kingdom?","London",["Manchester","Edinburgh","Cardiff"]],
  ["What is the capital of Canada?","Ottawa",["Toronto","Vancouver","Montreal"]],
  ["Which country is home to the Eiffel Tower?","France",["Italy","Spain","Germany"]],
  ["Which country has the Great Wall?","China",["India","Japan","Thailand"]],
  ["Which is the largest continent by area?","Asia",["Africa","Europe","North America"]],
  ["Which planet is known as the Red Planet?","Mars",["Venus","Jupiter","Mercury"]],
  ["Which star is closest to Earth?","The Sun",["Sirius","Polaris","Vega"]],
  ["What is the currency of the United Kingdom?","Pound sterling",["Euro","US dollar","Canadian dollar"]],
  ["What is the currency of Japan?","Yen",["Won","Yuan","Baht"]],
  ["Which animal is the largest mammal?","Blue whale",["African elephant","Giraffe","Hippopotamus"]],
  ["Which country is famous for the ancient city of Petra?","Jordan",["Egypt","Greece","Turkey"]],
  ["What is the capital of Australia?","Canberra",["Sydney","Melbourne","Perth"]],
  ["Which language is primarily spoken in Brazil?","Portuguese",["Spanish","French","English"]],
  ["Which ocean lies between Africa and Australia?","Indian Ocean",["Atlantic Ocean","Pacific Ocean","Arctic Ocean"]],
  ["What is the smallest prime number?","2",["1","3","5"]],
  ["Which country hosted the 2016 Summer Olympics?","Brazil",["Canada","United Kingdom","China"]],
  ["What is the name of the famous clock tower bell at the Palace of Westminster?","Big Ben",["Liberty Bell","Great Paul","Bells of St Paul's"]]
 ],
 "Mathematics":[
  ["What is 8 + 7?","15",["14","16","17"]],
  ["What is 12 × 4?","48",["36","42","52"]],
  ["What is 100 ÷ 5?","20",["15","25","30"]],
  ["What is 45 - 18?","27",["23","28","33"]],
  ["What is half of 90?","45",["40","50","55"]],
  ["What is 9 × 9?","81",["72","79","89"]],
  ["What is 144 ÷ 12?","12",["10","14","16"]],
  ["What is 25% of 200?","50",["25","40","75"]]
 ],
 "English":[
  ["What is the plural of child?","Children",["Childs","Childes","Childrens"]],
  ["Which word is a noun?","Teacher",["Quickly","Beautiful","Running"]],
  ["What is the opposite of ancient?","Modern",["Old","Historic","Past"]],
  ["Choose the correct spelling.","Beautiful",["Beutiful","Beautifull","Butiful"]],
  ["Which is a verb?","Run",["Table","Blue","Happiness"]],
  ["What is the past tense of go?","Went",["Goed","Gone","Going"]],
  ["Which punctuation ends a question?","Question mark",["Full stop","Comma","Colon"]],
  ["What is a synonym for happy?","Joyful",["Angry","Sad","Tired"]]
 ],
 "Science":[
  ["Which planet is called the Red Planet?","Mars",["Venus","Jupiter","Mercury"]],
  ["What is the chemical formula for water?","H2O",["CO2","O2","NaCl"]],
  ["Which organ pumps blood?","Heart",["Lungs","Brain","Liver"]],
  ["Which gas do humans need to breathe?","Oxygen",["Helium","Hydrogen","Neon"]],
  ["What is the largest planet?","Jupiter",["Earth","Mars","Saturn"]],
  ["What is the centre of an atom called?","Nucleus",["Cell","Electron","Molecule"]],
  ["Which part of a plant absorbs water?","Roots",["Flowers","Leaves","Fruit"]],
  ["What force pulls objects toward Earth?","Gravity",["Friction","Magnetism","Electricity"]]
 ],
 "Sports":[
  ["How many players does a football team have on the field?","11",["9","10","12"]],
  ["Which sport uses a racket and shuttlecock?","Badminton",["Tennis","Cricket","Golf"]],
  ["How many rings are on the Olympic symbol?","5",["4","6","7"]],
  ["Which sport is played at Wimbledon?","Tennis",["Football","Rugby","Basketball"]],
  ["What is the length of a marathon approximately?","42.195 km",["21 km","30 km","50 km"]],
  ["Which sport uses a bat and wickets?","Cricket",["Basketball","Swimming","Boxing"]],
  ["In football, what is a hat-trick?","Three goals by one player",["Two goals","Four goals","A penalty"]],
  ["Which sport uses a hoop?","Basketball",["Tennis","Golf","Swimming"]]
 ],
 "Funny Questions":[
  ["What has hands but cannot clap?","A clock",["A robot","A tree","A chair"]],
  ["What gets wetter as it dries?","A towel",["A sponge","A river","A cloud"]],
  ["What has a neck but no head?","A bottle",["A shirt","A snake","A tree"]],
  ["What has many keys but opens no locks?","A piano",["A door","A map","A phone"]],
  ["What goes up but never comes down?","Your age",["A balloon","A bird","Smoke"]],
  ["What has one eye but cannot see?","A needle",["A camera","A person","A fish"]],
  ["What can travel around the world while staying in a corner?","A stamp",["A plane","A map","A clock"]],
  ["What has teeth but cannot eat?","A comb",["A lion","A fork","A shark"]]
 ],
 "Riddles":[
  ["I speak without a mouth and hear without ears. What am I?","An echo",["A radio","A book","A bell"]],
  ["The more you take, the more you leave behind. What are they?","Footsteps",["Coins","Books","Pictures"]],
  ["What has cities but no houses?","A map",["A village","A country","A road"]],
  ["What has a face and two hands but no arms?","A clock",["A doll","A statue","A mirror"]],
  ["What has a head and a tail but no body?","A coin",["A snake","A dog","A fish"]],
  ["What runs but never walks?","A river",["A person","A horse","A child"]],
  ["What can you catch but not throw?","A cold",["A ball","A stone","A stick"]],
  ["What has pages but is not a book?","A calendar",["A phone","A table","A bag"]]
 ],
 "Story Questions":[
  ["Alex saves a little money each week to buy a book. What is Alex practising?","Saving",["Borrowing","Overspending","Gambling"]],
  ["Jordan plants seeds, waters them and gives them sunlight. What is Jordan growing?","Plants",["Fish","Cars","Books"]],
  ["Taylor helps an older neighbour carry shopping bags. What quality does Taylor show?","Kindness",["Anger","Carelessness","Pride"]],
  ["A student studies regularly and passes an important exam. What helped most?","Consistent preparation",["Luck alone","Avoiding books","Skipping class"]],
  ["A family checks the weather before planning a long hike. Why?","To prepare safely",["To waste time","To avoid planning","To make the trip longer"]],
  ["Morgan shares lunch with a classmate who forgot theirs. What does Morgan demonstrate?","Generosity",["Selfishness","Dishonesty","Impatience"]],
  ["A pedestrian looks both ways before crossing a street. What are they practising?","Road safety",["Cooking","Swimming","Shopping"]],
  ["A worker reads the instructions before operating new equipment. Why?","To use it correctly and safely",["To waste time","To damage it","To ignore safety"]]
 ],
 "Business & Money":[
  ["What is a budget?","A plan for income and spending",["A loan","A bank building","A receipt"]],
  ["What does profit mean?","Revenue minus costs",["Total expenses","A personal loan","A tax bill"]],
  ["What is saving?","Keeping money for future use",["Spending everything","Borrowing money","Losing money"]],
  ["Who is an entrepreneur?","Someone who starts or runs a business",["Only a customer","A tourist","A referee"]],
  ["What is a customer?","A person who buys goods or services",["A supplier only","A banknote","A building"]],
  ["What is an investment?","Putting resources into something for future returns",["Throwing money away","A shopping list","A salary slip"]],
  ["What is a business expense?","A cost of running a business",["A customer's name","A company logo","A profit"]],
  ["Why do businesses research customers?","To understand their needs",["To ignore them","To avoid feedback","To stop selling"]]
 ],
 "Technology":[
  ["What does CPU stand for?","Central Processing Unit",["Computer Power Utility","Central Program User","Control Processing Unit"]],
  ["What is a web browser used for?","Accessing websites",["Washing clothes","Printing money","Charging batteries"]],
  ["Which is an example of an operating system?","Android",["Google Search","Wi-Fi","Bluetooth"]],
  ["What does AI stand for?","Artificial Intelligence",["Automatic Internet","Advanced Input","Applied Information"]],
  ["What is a strong password?","A long, unique password",["123456","Your first name","password"]],
  ["What does email allow you to do?","Send electronic messages",["Print food","Repair a screen","Charge a phone"]],
  ["What is cloud storage?","Storing data on remote internet servers",["A weather forecast","A computer fan","A keyboard"]],
  ["What is phishing?","A trick to steal personal information",["A safe backup","A video format","A computer game"]]
 ],
 "Who Is Richest?":[
  ["Which publication tracks billionaire wealth?","Forbes",["NASA","UNESCO","WHO"]],
  ["What does net worth measure?","Assets minus liabilities",["Monthly salary only","Daily expenses","Cash in one pocket"]],
  ["Can billionaire rankings change over time?","Yes",["No, never","Only every 100 years","Only on weekends"]],
  ["What is an asset?","Something of value that you own",["A debt only","An expense","A tax"]],
  ["What is a share in a company?","A unit of ownership",["A shopping receipt","A bank loan","A tax return"]],
  ["What can affect estimated wealth?","Changes in asset values",["The weather only","Shoe size","Birthday"]],
  ["Is revenue the same as profit?","No",["Yes, always","Only for banks","Only for shops"]]
 ],
 "Life Skills":[
  ["What is active listening?","Giving attention and understanding",["Interrupting constantly","Ignoring people","Changing the topic"]],
  ["What helps manage time?","Prioritising tasks",["Avoiding plans","Doing everything at once","Never resting"]],
  ["What is empathy?","Understanding another person's feelings",["Making fun of people","Ignoring others","Always agreeing"]],
  ["What is a healthy way to handle disagreement?","Discuss respectfully",["Shout louder","Use insults","Refuse to listen"]],
  ["What is critical thinking?","Evaluating information and evidence",["Believing every claim","Guessing only","Avoiding questions"]],
  ["What is teamwork?","Working together toward a shared goal",["Competing against teammates","Avoiding responsibility","Working without communication"]],
  ["What is a goal?","A result you want to achieve",["An excuse","A random thought","A punishment"]],
  ["What is a useful study habit?","Regular revision",["Never practising","Only guessing","Avoiding feedback"]]
 ]
};
const ADVANCED_EXTRAS = {
 "General Knowledge":[
  ["Which treaty formally established the European Union?","The Maastricht Treaty",["The Treaty of Versailles","The Treaty of Rome","The Lisbon Treaty"]],
  ["Which Canadian province is officially bilingual at the provincial level?","New Brunswick",["Ontario","Quebec","Manitoba"]],
  ["Which UK scientist proposed evolution by natural selection?","Charles Darwin",["Isaac Newton","Michael Faraday","James Watt"]],
  ["Which US document begins with the words 'We the People'?","The US Constitution",["The Declaration of Independence","The Bill of Rights","The Emancipation Proclamation"]],
  ["Which ocean current helps keep Western Europe relatively mild?","The Gulf Stream",["The Labrador Current","The California Current","The Humboldt Current"]],
  ["What is the SI unit of electrical resistance?","Ohm",["Volt","Ampere","Watt"]],
  ["Which country was formerly known as Ceylon?","Sri Lanka",["Myanmar","Cambodia","Laos"]],
  ["In which year did the first human land on the Moon?","1969",["1959","1975","1981"]],
  ["Which organisation leads global public health work?","World Health Organization",["World Trade Organization","UNESCO","International Labour Organization"]],
  ["Which strait separates Great Britain from mainland Europe?","The Strait of Dover",["Strait of Gibraltar","Bering Strait","Strait of Hormuz"]]
 ],
 "Mathematics":[
  ["Solve: 15 × 12","180",["160","170","190"]],
  ["What is 3/4 of 80?","60",["40","50","70"]],
  ["What is the square root of 169?","13",["12","14","15"]]
 ],
 "Science":[
  ["What is the SI unit of force?","Newton",["Joule","Watt","Pascal"]],
  ["What is the pH of a neutral solution at 25°C?","7",["0","5","14"]],
  ["Which organelle produces most cellular ATP?","Mitochondrion",["Ribosome","Nucleus","Golgi apparatus"]]
 ],
 "English":[
  ["Which is a metaphor?","Time is a thief",["As cold as ice","He ran quickly","The sun is bright"]],
  ["What is the passive form of 'She wrote the letter'?","The letter was written by her",["She was writing","The letter writes her","She writes the letter"]],
  ["What is an antonym?","A word with an opposite meaning",["A word with the same meaning","A type of noun","A punctuation mark"]]
 ]
};

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function buildQuestionPool(category, difficulty) {
  if (!Object.prototype.hasOwnProperty.call(BANK, category)) return [];
  let source = BANK[category].slice();
  if ((difficulty === "Advanced" || difficulty === "Expert") && ADVANCED_EXTRAS[category]) {
    source.push(...ADVANCED_EXTRAS[category]);
  }
  if (difficulty === "Expert" && category === "Mathematics") {
    for (let i = 0; i < 15; i += 1) {
      const a = 17 + i * 3, b = 7 + (i % 9), answer = a * b;
      source.push([\`What is \${a} × \${b}?\`, String(answer), [String(answer + 7), String(answer - 9), String(answer + 13)]]);
    }
  }
  if (category === "Mathematics" && difficulty !== "Beginner") {
    for (let i = 0; i < 12; i += 1) {
      const a = 10 + i * 2, b = 3 + (i % 8), answer = a * b;
      source.push([\`Calculate \${a} × \${b}.\`, String(answer), [String(answer + 2), String(answer - 3), String(answer + 10)]]);
    }
  }
  if (difficulty === "Beginner") source = source.slice(0, Math.min(10, source.length));
  return source.map(([question, correct, wrong], index) => ({
    id: "q_" + slug(category) + "_" + index,
    question,
    correct,
    wrong: wrong.slice()
  }));
}

function fnvHash(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildTournamentQuestions(date) {
  const pool = [];
  Object.entries(BANK).forEach(([category, items]) => {
    (items || []).forEach((item, index) => {
      if (Array.isArray(item) && item.length >= 3) {
        pool.push({ category, index, item, id: "q_" + slug(category) + "_" + index });
      }
    });
  });
  pool.sort((a, b) => fnvHash(date + "|" + a.item[0]) - fnvHash(date + "|" + b.item[0]));
  return pool.slice(0, 5).map(({ category, item, id }) => {
    const options = [item[1], ...(item[2] || [])].slice(0, 4);
    const shift = fnvHash(date + "|" + item[0] + "|options") % options.length;
    const rotated = options.slice(shift).concat(options.slice(0, shift));
    return { id, category, question: item[0], options: rotated, correctIndex: rotated.indexOf(item[1]) };
  });
}

module.exports = { BANK, ADVANCED_EXTRAS, buildQuestionPool, buildTournamentQuestions, fnvHash };
