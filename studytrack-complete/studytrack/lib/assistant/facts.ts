// Built-in school knowledge. Study Buddie checks these short, reliable answers BEFORE searching the web,
// so common questions are answered instantly and correctly, even offline on the server side.
// To teach it more, add an entry here (or add a row to the `assistant_knowledge` table in Supabase,
// which needs no code change; see supabase/assistant-knowledge.sql).
//
// keywords: specific words or phrases a student would use. Phrases (2+ words) count more than single words.

export type Fact = { id: string; keywords: string[]; answer: string }

export const FACTS: Fact[] = [
  // ---------- Computers and technology ----------
  {
    id: 'babbage',
    keywords: ['babbage', 'charles babbage', 'father of the computer', 'father of computer', 'analytical engine', 'difference engine'],
    answer: `Charles Babbage (1791-1871), an English mathematician, is called the "father of the computer". He designed the Difference Engine and the Analytical Engine, a mechanical general-purpose computer that had ideas like a memory (the "store"), a processor (the "mill") and punched cards for input. Ada Lovelace wrote notes for it that are often called the first computer program.`,
  },
  {
    id: 'ada-lovelace',
    keywords: ['ada lovelace', 'lovelace', 'first programmer', 'first computer programmer'],
    answer: `Ada Lovelace (1815-1852) is often called the first computer programmer. She wrote an algorithm for Charles Babbage's Analytical Engine to calculate Bernoulli numbers and saw that machines could work with more than numbers.`,
  },
  {
    id: 'alan-turing',
    keywords: ['alan turing', 'turing', 'turing machine', 'father of computer science', 'father of artificial intelligence'],
    answer: `Alan Turing (1912-1954) was a British mathematician and a founder of computer science and artificial intelligence. He described the Turing machine, a simple model of computation, and helped break the German Enigma code in World War II.`,
  },
  {
    id: 'cpu',
    keywords: ['cpu', 'processor', 'central processing unit'],
    answer: `The CPU (central processing unit) is the "brain" of a computer. It reads instructions and carries them out: doing calculations, moving data and controlling other parts. Its speed is measured in GHz, and many CPUs have several cores that work at the same time.`,
  },
  {
    id: 'ram-rom',
    keywords: ['ram', 'rom', 'random access memory', 'memory vs storage'],
    answer: `RAM (random access memory) is the computer's fast, temporary working memory. It is erased when the power is off. ROM (read-only memory) holds permanent start-up instructions. Storage like an SSD or hard drive keeps your files even when the computer is off.`,
  },
  {
    id: 'internet-www',
    keywords: ['internet', 'world wide web', 'www', 'difference between internet and web', 'web browser'],
    answer: `The Internet is the worldwide network that connects computers. The World Wide Web is one service that runs on it: web pages linked together and opened with a browser. Email and online games also use the Internet but are not the Web. Tim Berners-Lee invented the Web in 1989-1991.`,
  },
  {
    id: 'binary',
    keywords: ['binary', 'binary number', 'bits and bytes', 'what is a bit', 'what is a byte', 'base 2'],
    answer: `Computers use binary, a number system with only 0 and 1. One binary digit is a bit, and 8 bits make a byte. Each place value is a power of 2 (1, 2, 4, 8, 16...). For example, binary 1011 = 8 + 2 + 1 = 11.`,
  },
  {
    id: 'algorithm',
    keywords: ['algorithm', 'what is an algorithm', 'flowchart', 'pseudocode'],
    answer: `An algorithm is a step-by-step set of instructions for solving a problem or doing a task, like a recipe. A flowchart draws the steps as shapes and arrows, and pseudocode writes them in plain, code-like English.`,
  },
  {
    id: 'ai',
    keywords: ['artificial intelligence', 'machine learning', 'what is ai'],
    answer: `Artificial intelligence (AI) is software that does tasks that normally need human thinking, like understanding language, recognizing pictures or making predictions. Machine learning is a kind of AI that learns patterns from lots of examples instead of following only fixed rules.`,
  },

  // ---------- Mathematics ----------
  {
    id: 'pythagorean',
    keywords: ['pythagorean', 'pythagoras', 'pythagorean theorem', 'hypotenuse'],
    answer: `The Pythagorean theorem says that in a right triangle, a² + b² = c², where c is the hypotenuse (the longest side, opposite the right angle) and a and b are the other two sides. Example: sides 3 and 4 give c² = 9 + 16 = 25, so c = 5.`,
  },
  {
    id: 'area-perimeter',
    keywords: ['area of a circle', 'area of circle', 'circumference', 'area of a triangle', 'area of triangle', 'area of a rectangle', 'area of rectangle', 'area of a square', 'perimeter', 'area formula', 'volume of a cylinder', 'volume of a sphere', 'volume of a cube'],
    answer: `Common formulas:
- Rectangle: area = length × width; perimeter = 2(l + w)
- Square: area = s²; perimeter = 4s
- Triangle: area = ½ × base × height
- Circle: area = πr²; circumference = 2πr (π ≈ 3.14159)
- Cube: volume = s³; Rectangular box: V = l × w × h
- Cylinder: V = πr²h; Sphere: V = (4/3)πr³`,
  },
  {
    id: 'quadratic',
    keywords: ['quadratic formula', 'quadratic equation', 'solve quadratic', 'discriminant'],
    answer: `For a quadratic equation ax² + bx + c = 0, the quadratic formula is x = (−b ± √(b² − 4ac)) / 2a. The part under the root, b² − 4ac, is the discriminant: if it is positive there are 2 real solutions, if zero there is 1, and if negative there are no real solutions.`,
  },
  {
    id: 'slope',
    keywords: ['slope', 'slope formula', 'equation of a line', 'slope intercept', 'y = mx + b', 'linear equation'],
    answer: `Slope m = (y₂ − y₁) / (x₂ − x₁), the "rise over run". The slope-intercept form of a line is y = mx + b, where m is the slope and b is the y-intercept (where the line crosses the y-axis).`,
  },
  {
    id: 'mean-median-mode',
    keywords: ['mean median mode', 'median', 'mode of data', 'finding the mode', 'arithmetic mean', 'how to find the mean', 'how to find the average', 'range of data', 'measures of central tendency'],
    answer: `- Mean (average): add all values, then divide by how many there are.
- Median: the middle value when the numbers are in order (for an even count, the average of the two middle ones).
- Mode: the value that appears most often.
- Range: highest value minus lowest value.`,
  },
  {
    id: 'percent',
    keywords: ['percentage', 'percent', 'how to compute percent', 'percent formula', 'percent increase', 'percent decrease', 'discount'],
    answer: `Percent means "per hundred".
- X% of Y = (X ÷ 100) × Y. Example: 15% of 200 = 0.15 × 200 = 30.
- Percent = (part ÷ whole) × 100.
- Percent change = (new − old) ÷ old × 100.
- Discount price = original price × (1 − discount rate).`,
  },
  {
    id: 'fractions',
    keywords: ['add fractions', 'subtract fractions', 'multiply fractions', 'divide fractions', 'fraction', 'fractions', 'lowest terms', 'common denominator'],
    answer: `- Add or subtract: make the denominators the same, then add or subtract the numerators. 1/2 + 1/3 = 3/6 + 2/6 = 5/6.
- Multiply: multiply the tops and the bottoms. 2/3 × 3/4 = 6/12 = 1/2.
- Divide: flip the second fraction and multiply (keep, change, flip).
- Always reduce the answer to lowest terms.`,
  },
  {
    id: 'pemdas',
    keywords: ['pemdas', 'bodmas', 'order of operations'],
    answer: `Order of operations (PEMDAS / BODMAS): Parentheses (Brackets) first, then Exponents (Orders), then Multiplication and Division from left to right, then Addition and Subtraction from left to right. Example: 2 + 3 × 4 = 2 + 12 = 14.`,
  },
  {
    id: 'prime',
    keywords: ['prime number', 'prime numbers', 'composite number', 'what is a prime', 'prime factor', 'factors of', 'multiples of', 'gcf', 'lcm', 'greatest common factor', 'least common multiple'],
    answer: `A prime number is greater than 1 and has exactly two factors: 1 and itself (2, 3, 5, 7, 11, 13...). 2 is the only even prime. A composite number has more than two factors. GCF is the biggest number that divides all the numbers; LCM is the smallest number they all divide into.`,
  },
  {
    id: 'angles-triangle',
    keywords: ['sum of angles', 'angles of a triangle', 'interior angles', 'types of triangles', 'types of angles', 'acute angle', 'obtuse angle', 'right angle', 'complementary', 'supplementary'],
    answer: `The angles of a triangle add up to 180°. A quadrilateral's angles add up to 360°. Angle types: acute (less than 90°), right (exactly 90°), obtuse (between 90° and 180°), straight (180°). Complementary angles add to 90°; supplementary angles add to 180°.`,
  },
  {
    id: 'trig',
    keywords: ['sohcahtoa', 'trigonometry', 'sine cosine tangent', 'sine', 'cosine', 'tangent'],
    answer: `In a right triangle: sin θ = opposite ÷ hypotenuse, cos θ = adjacent ÷ hypotenuse, tan θ = opposite ÷ adjacent. A memory trick is SOH-CAH-TOA.`,
  },
  {
    id: 'exponents',
    keywords: ['laws of exponents', 'exponent rules', 'exponents', 'scientific notation', 'negative exponent', 'zero exponent'],
    answer: `Laws of exponents: aᵐ × aⁿ = aᵐ⁺ⁿ; aᵐ ÷ aⁿ = aᵐ⁻ⁿ; (aᵐ)ⁿ = aᵐⁿ; a⁰ = 1 (for a ≠ 0); a⁻ⁿ = 1/aⁿ. Scientific notation writes a number as a × 10ⁿ with 1 ≤ a < 10, for example 45,000 = 4.5 × 10⁴.`,
  },

  // ---------- Science ----------
  {
    id: 'photosynthesis',
    keywords: ['photosynthesis', 'chlorophyll', 'how do plants make food'],
    answer: `Photosynthesis is how plants, algae and some bacteria make their own food. In the chloroplasts, chlorophyll captures sunlight and uses its energy to turn carbon dioxide and water into glucose (sugar) and oxygen:
6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂.`,
  },
  {
    id: 'cellular-respiration',
    keywords: ['cellular respiration', 'respiration', 'mitochondria', 'mitochondrion', 'powerhouse of the cell', 'atp'],
    answer: `Cellular respiration releases energy from food. In the mitochondria ("powerhouse of the cell"), glucose and oxygen are changed into carbon dioxide, water and ATP, the energy molecule cells use: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy.`,
  },
  {
    id: 'cell',
    keywords: ['cell theory', 'parts of a cell', 'plant cell', 'animal cell', 'cell organelles', 'organelles', 'cell membrane', 'nucleus', 'cell wall', 'prokaryotic', 'eukaryotic'],
    answer: `The cell is the basic unit of life. Key parts: nucleus (holds DNA and controls the cell), cell membrane (controls what goes in and out), cytoplasm (jelly-like fluid), mitochondria (make energy), ribosomes (make proteins). Plant cells also have a cell wall and chloroplasts. Eukaryotic cells have a nucleus; prokaryotic cells (bacteria) do not.`,
  },
  {
    id: 'dna',
    keywords: ['dna', 'gene', 'genes', 'chromosome', 'chromosomes', 'genetics', 'heredity', 'dominant and recessive', 'punnett square', 'mendel'],
    answer: `DNA (deoxyribonucleic acid) carries the instructions of life in a double-helix shape. A gene is a section of DNA that codes for a trait. Chromosomes are coiled DNA; humans have 46 (23 pairs). Gregor Mendel, the father of genetics, showed that traits pass down as dominant or recessive alleles, which a Punnett square can predict.`,
  },
  {
    id: 'water-cycle',
    keywords: ['water cycle', 'evaporation', 'condensation', 'precipitation', 'hydrologic cycle'],
    answer: `The water cycle is the continuous movement of water: the sun heats water so it evaporates into vapor; the vapor cools and condenses into clouds; water falls as precipitation (rain, snow, hail); then it collects in rivers, lakes, oceans and underground and the cycle repeats.`,
  },
  {
    id: 'states-of-matter',
    keywords: ['states of matter', 'solid liquid gas', 'melting point', 'boiling point', 'freezing point', 'sublimation', 'plasma'],
    answer: `Matter commonly exists as a solid (fixed shape and volume), a liquid (fixed volume, takes the shape of its container) or a gas (no fixed shape or volume). Changes: melting (solid→liquid), freezing (liquid→solid), evaporation or boiling (liquid→gas), condensation (gas→liquid), sublimation (solid→gas). Plasma is a fourth state found in stars. Water freezes at 0 °C and boils at 100 °C at sea level.`,
  },
  {
    id: 'atom',
    keywords: ['atom', 'atoms', 'proton', 'protons', 'neutron', 'neutrons', 'electron', 'electrons', 'atomic number', 'parts of an atom', 'atomic structure'],
    answer: `An atom has a nucleus made of protons (positive) and neutrons (no charge), with electrons (negative) moving around it. The atomic number is the number of protons, and it decides which element the atom is. In a neutral atom, protons = electrons.`,
  },
  {
    id: 'periodic-table',
    keywords: ['periodic table', 'mendeleev', 'chemical element', 'chemical elements', 'nonmetals', 'noble gases', 'halogens', 'alkali metals'],
    answer: `The periodic table arranges the elements by atomic number. Columns are groups (elements in a group behave alike) and rows are periods. Dmitri Mendeleev created the first widely used version in 1869. Examples: noble gases (He, Ne, Ar) rarely react; alkali metals (Li, Na, K) are very reactive; halogens (F, Cl, Br) are reactive nonmetals.`,
  },
  {
    id: 'ph-acids',
    keywords: ['ph scale', 'acid', 'acids', 'acids and bases', 'acid and base', 'litmus'],
    answer: `The pH scale runs from 0 to 14. Below 7 is acidic (like lemon juice), 7 is neutral (pure water) and above 7 is basic or alkaline (like soap). Acids turn blue litmus paper red; bases turn red litmus paper blue.`,
  },
  {
    id: 'newton-laws',
    keywords: ['newton', "newton's laws", 'laws of motion', 'first law of motion', 'second law of motion', 'third law of motion', 'inertia', 'f = ma', 'force equals mass times acceleration'],
    answer: `Newton's laws of motion:
1. Inertia: an object stays at rest or keeps moving at constant velocity unless a net force acts on it.
2. F = ma: force equals mass times acceleration.
3. For every action there is an equal and opposite reaction.`,
  },
  {
    id: 'speed-velocity',
    keywords: ['speed formula', 'velocity', 'acceleration', 'distance speed time', 'kinematics'],
    answer: `Speed = distance ÷ time. Velocity is speed with a direction. Acceleration = change in velocity ÷ time. Useful kinematics formulas: v = u + at, and s = ut + ½at² (u = starting speed, v = final speed, a = acceleration, t = time, s = distance).`,
  },
  {
    id: 'energy',
    keywords: ['kinetic energy', 'potential energy', 'law of conservation of energy', 'conservation of energy', 'forms of energy', 'work formula', 'power formula'],
    answer: `Energy can't be created or destroyed, only changed from one form to another (conservation of energy). Kinetic energy (moving) = ½mv². Gravitational potential energy (stored by height) = mgh. Work = force × distance, measured in joules (J). Power = work ÷ time, measured in watts (W).`,
  },
  {
    id: 'gravity',
    keywords: ['gravity', 'gravitational force', 'law of universal gravitation', 'acceleration due to gravity', 'free fall', 'weight vs mass'],
    answer: `Gravity is the force that attracts objects with mass toward each other. On Earth, free-falling objects accelerate at about 9.8 m/s². Weight = mass × gravity (W = mg): mass is how much matter you have (kg) and stays the same everywhere, while weight is a force (N) that changes with gravity. Isaac Newton described the law of universal gravitation.`,
  },
  {
    id: 'electricity',
    keywords: ["ohm's law", 'ohms law', 'voltage', 'current and resistance', 'electric circuit', 'series and parallel', 'series circuit', 'parallel circuit', 'electric current'],
    answer: `Ohm's law: V = I × R (voltage in volts = current in amperes × resistance in ohms). In a series circuit there is one path and the current is the same everywhere. In a parallel circuit there are several paths, and each branch gets the full voltage.`,
  },
  {
    id: 'light-sound',
    keywords: ['speed of light', 'speed of sound', 'electromagnetic spectrum', 'reflection and refraction', 'refraction', 'wavelength', 'frequency', 'transverse wave', 'longitudinal wave'],
    answer: `Light travels at about 300,000 km/s (3 × 10⁸ m/s) in a vacuum. Sound is slower, about 343 m/s in air, and needs a medium. Wave speed = frequency × wavelength. Reflection is light bouncing off a surface; refraction is light bending when it enters a different material. The electromagnetic spectrum, from long to short wavelength, is radio, microwave, infrared, visible light, ultraviolet, X-rays and gamma rays.`,
  },
  {
    id: 'solar-system',
    keywords: ['solar system', 'planets', 'order of the planets', 'how many planets', 'largest planet', 'smallest planet', 'red planet', 'closest planet to the sun'],
    answer: `The solar system has 8 planets. In order from the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. Mercury is the closest and smallest, Jupiter is the largest, and Mars is the "Red Planet". Pluto is classified as a dwarf planet.`,
  },
  {
    id: 'moon-seasons',
    keywords: ['phases of the moon', 'moon phases', 'seasons', 'why do we have seasons', 'solar eclipse', 'lunar eclipse', 'earth rotation', 'earth revolution', 'day and night'],
    answer: `Earth's rotation on its axis (about 24 hours) causes day and night. Its revolution around the Sun (about 365¼ days) is one year. Seasons happen because Earth's axis is tilted about 23.5°, not because of distance from the Sun. The Moon's phases come from how much of its sunlit half we see as it orbits Earth (about 29.5 days). A solar eclipse happens when the Moon blocks the Sun; a lunar eclipse when Earth's shadow falls on the Moon.`,
  },
  {
    id: 'rocks-earth',
    keywords: ['igneous', 'sedimentary', 'metamorphic', 'rock cycle', 'types of rocks', 'layers of the earth', 'crust mantle core', 'plate tectonics', 'earthquake', 'volcano'],
    answer: `Three rock types: igneous (formed from cooled magma or lava), sedimentary (layers of compacted sediments) and metamorphic (changed by heat and pressure). Earth's layers are the crust, mantle, outer core (liquid) and inner core (solid). The crust is broken into tectonic plates; earthquakes and volcanoes happen mostly where the plates meet, such as the Pacific Ring of Fire, which includes the Philippines.`,
  },
  {
    id: 'food-chain',
    keywords: ['food chain', 'food web', 'producer', 'consumer', 'decomposer', 'ecosystem', 'herbivore', 'carnivore', 'omnivore', 'trophic level'],
    answer: `A food chain shows how energy passes through living things. Producers (plants) make food using sunlight, consumers eat other organisms (herbivores eat plants, carnivores eat animals, omnivores eat both), and decomposers (fungi, bacteria) break down dead matter. A food web is many food chains linked together.`,
  },
  {
    id: 'evolution',
    keywords: ['evolution', 'natural selection', 'charles darwin', 'darwin', 'adaptation', 'survival of the fittest'],
    answer: `Evolution is the change in the inherited traits of a population over many generations. Charles Darwin explained it through natural selection: individuals with traits that suit their environment survive and reproduce more, so those traits become more common. An adaptation is a trait that helps an organism survive.`,
  },
  {
    id: 'human-body',
    keywords: ['organ systems', 'human body systems', 'digestive system', 'circulatory system', 'respiratory system', 'nervous system', 'skeletal system', 'how many bones', 'parts of the heart', 'function of the heart', 'function of the lungs', 'largest organ'],
    answer: `Major body systems: digestive (breaks down food), circulatory (heart and blood vessels move blood), respiratory (lungs bring in oxygen), nervous (brain, spinal cord and nerves send signals), skeletal (206 bones in an adult), muscular (movement), excretory (removes waste) and immune (fights disease). The skin is the body's largest organ.`,
  },
  {
    id: 'scientific-method',
    keywords: ['scientific method', 'hypothesis', 'independent variable', 'dependent variable', 'controlled variable', 'experiment steps'],
    answer: `The scientific method: 1) ask a question, 2) research, 3) form a hypothesis (a testable prediction), 4) do an experiment, 5) collect and analyze data, 6) draw a conclusion, 7) share the results. The independent variable is what you change, the dependent variable is what you measure, and controlled variables stay the same.`,
  },

  // ---------- Geography and Philippines ----------
  {
    id: 'ph-basic',
    keywords: ['capital of the philippines', 'philippines capital', 'how many islands', 'islands in the philippines', 'philippine national language', 'national language of the philippines', 'philippine national flower', 'sampaguita', 'philippine national bird', 'philippine eagle', 'national animal of the philippines', 'carabao'],
    answer: `The Philippines has about 7,641 islands in three main island groups: Luzon, Visayas and Mindanao. The capital is Manila, and the national language is Filipino. The national flower is the sampaguita, the national bird is the Philippine eagle, and the national animal is the carabao.`,
  },
  {
    id: 'rizal',
    keywords: ['jose rizal', 'rizal', 'noli me tangere', 'el filibusterismo', 'national hero of the philippines', 'philippine national hero'],
    answer: `Dr. José Rizal (1861-1896) is the national hero of the Philippines. He was a doctor, writer and reformer who wrote the novels Noli Me Tangere (1887) and El Filibusterismo (1891) to expose the abuses of Spanish rule. He was executed by the Spanish on December 30, 1896 in Bagumbayan (now Luneta Park).`,
  },
  {
    id: 'bonifacio-katipunan',
    keywords: ['bonifacio', 'andres bonifacio', 'katipunan', 'kkk', 'father of the philippine revolution', 'cry of pugad lawin', 'pugad lawin'],
    answer: `Andrés Bonifacio is called the "Father of the Philippine Revolution". He founded the Katipunan (KKK, Kataastaasang Kagalanggalangang Katipunan ng mga Anak ng Bayan) in 1892 to fight for independence from Spain. The revolution began in August 1896 with the Cry of Pugad Lawin (also called the Cry of Balintawak).`,
  },
  {
    id: 'ph-independence',
    keywords: ['philippine independence', 'independence day', 'june 12', 'aguinaldo', 'emilio aguinaldo', 'first president of the philippines', 'malolos', 'first philippine republic'],
    answer: `Emilio Aguinaldo declared Philippine independence from Spain on June 12, 1898 in Kawit, Cavite, and he became the first president of the First Philippine Republic (Malolos Republic) in 1899. The Philippines was later governed by the United States, and full independence was recognized on July 4, 1946. Independence Day is celebrated on June 12.`,
  },
  {
    id: 'edsa',
    keywords: ['edsa', 'people power', 'edsa revolution', 'ferdinand marcos', 'martial law', 'corazon aquino', 'cory aquino'],
    answer: `The EDSA People Power Revolution (February 22-25, 1986) was a peaceful uprising of millions of Filipinos along EDSA in Metro Manila. It ended the rule of President Ferdinand Marcos, who had declared martial law in 1972, and brought Corazon "Cory" Aquino to the presidency as the first woman president of the Philippines.`,
  },
  {
    id: 'ph-geography',
    keywords: ['highest mountain in the philippines', 'mount apo', 'longest river in the philippines', 'cagayan river', 'largest island in the philippines', 'largest lake in the philippines', 'laguna de bay', 'pacific ring of fire', 'typhoon'],
    answer: `Mount Apo (about 2,954 m, in Mindanao) is the highest mountain in the Philippines. The Cagayan River is the longest river, Luzon is the largest island, and Laguna de Bay is the largest lake. The country lies in the typhoon belt and along the Pacific Ring of Fire, so it has frequent typhoons, earthquakes and volcanoes.`,
  },
  {
    id: 'continents-oceans',
    keywords: ['continents', 'how many continents', 'oceans', 'how many oceans', 'largest ocean', 'largest continent', 'longest river in the world', 'highest mountain in the world', 'mount everest', 'largest country', 'smallest country', 'largest desert'],
    answer: `There are 7 continents: Asia (largest), Africa, North America, South America, Antarctica, Europe and Australia/Oceania (smallest). There are 5 oceans: Pacific (largest), Atlantic, Indian, Southern and Arctic. Mount Everest (about 8,849 m) is the highest mountain above sea level. The Nile and the Amazon are the longest rivers, Russia is the largest country by area, and Vatican City is the smallest.`,
  },
  {
    id: 'equator-latitude',
    keywords: ['latitude', 'longitude', 'equator', 'prime meridian', 'hemisphere', 'tropic of cancer', 'tropic of capricorn'],
    answer: `Latitude lines run east-west and measure distance north or south of the Equator (0°). Longitude lines run north-south and measure distance east or west of the Prime Meridian (0°, through Greenwich, England). The Equator divides Earth into the Northern and Southern Hemispheres. The Philippines lies near the Equator, in the tropics.`,
  },
  {
    id: 'asean',
    keywords: ['asean', 'southeast asia countries', 'member countries of asean', 'united nations', 'un headquarters'],
    answer: `ASEAN (Association of Southeast Asian Nations) was founded in 1967. The Philippines is one of its five founding members, with Indonesia, Malaysia, Singapore and Thailand. It now has 10 members, with Brunei, Cambodia, Laos, Myanmar and Vietnam joining later. The United Nations was founded in 1945 and is headquartered in New York City.`,
  },

  // ---------- World history ----------
  {
    id: 'ww1-ww2',
    keywords: ['world war 1', 'world war i', 'ww1', 'world war 2', 'world war ii', 'ww2', 'when did world war', 'hitler', 'holocaust', 'pearl harbor', 'axis powers', 'allied powers'],
    answer: `World War I (1914-1918) began after the assassination of Archduke Franz Ferdinand and was fought mainly between the Allied Powers and the Central Powers. World War II (1939-1945) was fought between the Allies (such as the UK, USA, Soviet Union and China) and the Axis powers (Germany, Italy and Japan). It began when Germany invaded Poland in 1939. Japan's attack on Pearl Harbor (December 7, 1941) brought the USA in, and Japan invaded the Philippines the same month.`,
  },
  {
    id: 'french-american-revolution',
    keywords: ['french revolution', 'american revolution', 'declaration of independence', 'george washington', 'napoleon', 'bastille', 'industrial revolution'],
    answer: `The American Revolution (1775-1783) won the thirteen colonies' independence from Britain; the Declaration of Independence was adopted on July 4, 1776, and George Washington became the first US president. The French Revolution began in 1789 with the storming of the Bastille and ended the monarchy; Napoleon Bonaparte later took power. The Industrial Revolution began in Britain in the late 1700s, when machines and factories replaced much hand work.`,
  },
  {
    id: 'ancient-civilizations',
    keywords: ['ancient egypt', 'pyramids', 'pharaoh', 'ancient greece', 'ancient rome', 'roman empire', 'mesopotamia', 'cuneiform', 'indus valley', 'ancient china', 'great wall of china', 'maya', 'aztec', 'inca'],
    answer: `Early civilizations grew near rivers: Mesopotamia (Tigris and Euphrates, invented cuneiform writing), Egypt (the Nile, pharaohs and pyramids), the Indus Valley and ancient China (Yellow River). Ancient Greece is known for democracy in Athens, philosophy and the Olympic Games. Ancient Rome began as a city, became a republic and then an empire, and left us Roman law, roads and the Latin language. In the Americas, the Maya, Aztec and Inca built great civilizations.`,
  },
  {
    id: 'colonization-magellan',
    keywords: ['magellan', 'ferdinand magellan', 'lapu-lapu', 'lapu lapu', 'battle of mactan', 'spanish colonization', 'spanish colonial period', 'legazpi', 'galleon trade', 'manila galleon', 'american colonial period'],
    answer: `Ferdinand Magellan, a Portuguese explorer sailing for Spain, reached the Philippines in 1521 and was killed by Lapu-Lapu's warriors in the Battle of Mactan on April 27, 1521. Spain began colonizing the islands in 1565 under Miguel López de Legazpi, and ruled for more than 300 years. The Manila-Acapulco galleon trade linked Asia and the Americas. After the Spanish-American War (1898), the Philippines came under US rule.`,
  },

  // ---------- English and literature ----------
  {
    id: 'parts-of-speech',
    keywords: ['parts of speech', 'noun', 'pronoun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'interjection', 'what is a noun', 'what is a verb'],
    answer: `The 8 parts of speech: noun (person, place, thing or idea), pronoun (replaces a noun: he, she, they), verb (action or state), adjective (describes a noun), adverb (describes a verb, adjective or another adverb), preposition (shows relationship: in, on, under), conjunction (joins words or sentences: and, but, or) and interjection (shows strong feeling: wow!).`,
  },
  {
    id: 'tenses',
    keywords: ['verb tense', 'verb tenses', 'past tense', 'present tense', 'future tense', 'present perfect', 'past perfect', 'subject verb agreement', 'subject-verb agreement'],
    answer: `Basic tenses: past (I walked), present (I walk), future (I will walk). Perfect tenses use "have/has/had" + past participle: present perfect (I have walked), past perfect (I had walked). In subject-verb agreement, a singular subject takes a singular verb ("She walks") and a plural subject takes a plural verb ("They walk").`,
  },
  {
    id: 'figures-of-speech',
    keywords: ['simile', 'metaphor', 'personification', 'hyperbole', 'alliteration', 'onomatopoeia', 'idiom', 'figure of speech', 'figures of speech', 'irony', 'oxymoron'],
    answer: `- Simile: compares with "like" or "as" (brave as a lion).
- Metaphor: says one thing is another (time is money).
- Personification: gives human traits to non-human things (the wind whispered).
- Hyperbole: big exaggeration (I'm so hungry I could eat a horse).
- Alliteration: repeated starting sounds (Peter Piper picked).
- Onomatopoeia: words that sound like what they mean (buzz, splash).
- Idiom: a phrase with a non-literal meaning (break a leg).`,
  },
  {
    id: 'literary-elements',
    keywords: ['elements of a story', 'story elements', 'plot of a story', 'story plot', 'theme of a story', 'setting of a story', 'protagonist', 'antagonist', 'climax', 'types of conflict', 'point of view', 'literary elements', 'theme vs main idea'],
    answer: `Story elements: characters (the protagonist is the main character, the antagonist opposes them), setting (time and place), plot (the events: exposition, rising action, climax, falling action, resolution), conflict (the problem) and theme (the lesson or big idea). Point of view is who tells the story: first person (I), second person (you) or third person (he/she/they).`,
  },
  {
    id: 'essay-writing',
    keywords: ['how to write an essay', 'essay structure', 'thesis statement', 'paragraph structure', 'topic sentence', 'introduction body conclusion', 'writing a paragraph', 'persuasive essay', 'narrative essay'],
    answer: `A good essay has an introduction (a hook and a thesis statement that states your main point), body paragraphs (each with one topic sentence, supporting evidence or examples, and an explanation) and a conclusion (restate the thesis in new words and finish with a final thought). Plan first with an outline, then write, then revise and proofread.`,
  },
  {
    id: 'punctuation',
    keywords: ['comma rules', 'when to use a comma', 'apostrophe', 'semicolon', 'colon', 'capitalization rules', 'quotation marks', 'its vs it\'s', 'their there they\'re', 'your vs you\'re'],
    answer: `- Comma: separates items in a list, joins sentences with and/but/or, and follows an introductory phrase.
- Apostrophe: shows possession (Maria's book) or a contraction (it's = it is). "Its" without an apostrophe is possessive.
- Semicolon: joins two closely related sentences. Colon: introduces a list or explanation.
- their = belonging to them; there = place; they're = they are. your = belonging to you; you're = you are.`,
  },

  // ---------- Economics, civics, values ----------
  {
    id: 'economics',
    keywords: ['supply and demand', 'inflation', 'gdp', 'scarcity', 'opportunity cost', 'needs and wants', 'economics', 'factors of production'],
    answer: `Economics studies how people use limited resources to meet unlimited wants. Scarcity is why we must choose, and opportunity cost is the value of the next best thing you give up. Supply and demand: when demand rises and supply stays the same, prices rise; when supply rises and demand stays the same, prices fall. Inflation is a general rise in prices over time. GDP is the total value of goods and services a country produces in a year.`,
  },
  {
    id: 'government',
    keywords: ['three branches of government', 'branches of government', 'executive legislative judicial', 'democracy', 'republic', 'constitution', 'separation of powers', 'monarchy'],
    answer: `Many governments, including the Philippines, divide power into three branches: the legislative (makes laws; in the Philippines the Senate and House of Representatives), the executive (carries out laws, headed by the President) and the judicial (interprets laws, headed by the Supreme Court). This separation of powers keeps any one branch from becoming too powerful. A democracy is government by the people, usually through voting.`,
  },

  // ---------- Study skills ----------
  {
    id: 'memory-techniques',
    keywords: ['how to memorize', 'memorize', 'remember better', 'mnemonic', 'active recall', 'spaced repetition', 'feynman technique', 'pomodoro', 'cornell notes', 'mind map', 'how to take notes'],
    answer: `Proven ways to remember more:
- Active recall: close your notes and test yourself or use flashcards.
- Spaced repetition: review after 1 day, 3 days, a week, then longer.
- Pomodoro: study 25 minutes, rest 5 minutes, and take a longer break after four rounds.
- Feynman technique: explain the topic in simple words as if teaching a younger student.
- Mnemonics: make a silly sentence or acronym (like PEMDAS).
- Cornell notes and mind maps help you organize notes.
Focus Cadence's reviewer maker can turn your notes into flashcards and a quiz.`,
  },
  {
    id: 'exam-tips',
    keywords: ['exam tips', 'how to prepare for an exam', 'prepare for exam', 'exam anxiety', 'test anxiety', 'nervous before exam', 'cramming', 'sleep before exam', 'how to study for a test'],
    answer: `To prepare for an exam: start early and use the review plan in Focus Cadence, study the hardest topics first, practice with past questions or a quiz, and sleep well the night before (sleep helps memory). On exam day, eat, read the instructions carefully, answer the easy questions first, and breathe slowly if you feel nervous. Cramming the night before works much worse than short daily review.`,
  },
  {
    id: 'procrastination-focus',
    keywords: ['procrastination', 'procrastinate', 'can\'t focus', 'cannot focus', 'how to focus', 'lack of motivation', 'motivation', 'distracted', 'time management', 'how to manage time', 'burnout'],
    answer: `To beat procrastination: break a big task into tiny steps, start with just 5 minutes, put your phone in another room, and reward yourself after each study block. Make a list of the day's top 3 tasks, plan your week (Focus Cadence's Tasks and Schedule pages help), and take real breaks, sleep and water. If you feel overwhelmed all the time, talk to a parent, teacher or school counselor.`,
  },
]
