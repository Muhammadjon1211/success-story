/**
 * Best guess of male/female from a person's name, for the cartoon face.
 * The admin can set it by hand; this is only used while it is not set.
 * Mostly Uzbek names (Latin script) plus common English/Russian nicknames.
 */
export type Gender = 'male' | 'female'

const FEMALE = new Set([
  // Uzbek
  'iqboloy', 'nigora', 'dilnoza', 'malika', 'madina', 'zarina', 'sevara', 'kamola', 'shahnoza', 'shaxnoza', 'feruza',
  'mohira', 'moxira', 'gulnora', 'gulnoza', 'nodira', 'nilufar', 'nilufar', 'dilfuza', 'dilorom', 'munisa', 'muxlisa',
  'mukhlisa', 'sabina', 'sitora', 'laylo', 'lola', 'maftuna', 'marjona', 'mohinur', 'moxinur', 'nargiza', 'nasiba',
  'oydin', 'rayhona', 'sarvinoz', 'shahzoda', 'umida', 'yulduz', 'zulfiya', 'zilola', 'aziza', 'barno', 'charos',
  'durdona', 'ezoza', 'farangiz', 'fotima', 'gavhar', 'hilola', 'iroda', 'kumush', 'mavluda', 'mehribon', 'munira',
  'nafisa', 'ozoda', 'robiya', 'sabohat', 'sadoqat', 'shoira', 'xurshida', 'khurshida', 'zebo', 'dildora', 'diyora',
  'gulchehra', 'gulshan', 'mohlaroy', 'yorqinoy', 'oysha', 'oyshabonu', 'ruxshona', 'rukhshona', 'shohista', 'nozima',
  'asal', 'asila', 'muslima', 'mubina', 'madinabonu', 'sarvara', 'lobar', 'nilu', 'dilya', 'kamila', 'amina',
  // English / Russian
  'anna', 'maria', 'mariya', 'sofia', 'sophia', 'emma', 'olivia', 'ava', 'mia', 'lily', 'kate', 'nana', 'sarah', 'sara',
  'jessica', 'elena', 'alina', 'diana', 'lisa', 'julia', 'emily', 'grace', 'chloe', 'zoe', 'ella', 'amy', 'lucy',
  'ellie', 'katya', 'natasha', 'olga', 'irina', 'svetlana', 'jane', 'jenny', 'rose', 'ruby', 'sophie', 'hannah', 'nina',
])

/** names that end like female ones but are male */
const MALE = new Set([
  'musa', 'isa', 'iso', 'yahyo', 'yahya', 'mustafa', 'hamza', 'ota', 'luqmon', 'nikita', 'sasha', 'misha', 'ilya',
  'kolya', 'joshua', 'luca', 'ezra', 'roy', 'roi', 'bakha', 'sherzod', 'shahzod', 'shakhzod', 'avaz', 'noah', 'elijah',
])

const clean = (s: string) => s.toLowerCase().replace(/[’'`ʻʼ‘]/g, '').replace(/[^a-z]/g, '')

function femaleName(raw: string): boolean {
  const n = clean(raw)
  if (!n || MALE.has(n)) return false
  if (FEMALE.has(n)) return true
  if (/^gul/.test(n)) return true
  // -boy / -bay are male (Toshboy); -oy, -bonu, -niso, -xonim, -noz are female; most -a names are female
  if (/(boy|bay)$/.test(n)) return false
  return /(oy|bonu|niso|nisa|xonim|khonim|noz)$/.test(n) || /[^aeiou]a$/.test(n)
}

/** The first name decides; the nickname is only used when there is no real name. */
export function guessGender(fullName: string, nickname: string): Gender {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  const hasName = !!first && !/^no data/i.test(fullName.trim())
  if (hasName) return femaleName(first) ? 'female' : 'male'
  return femaleName(nickname) ? 'female' : 'male'
}
