/**
 * The walkthrough: 64 events of the Bible in the order they happened, each with
 * a passage, a place where one is known, and a line of the text.
 *
 * Years are the traditional ones (creation from Ussher, the Exodus from
 * 1 Kings 6:1) and most of those before David are approximate. Every highlight
 * is BSB wording; quotes.test.ts checks it against highlightRef.
 */

export type WalkthroughEra =
  | "Primeval"
  | "Patriarchs"
  | "Egypt & Exodus"
  | "Conquest"
  | "Judges"
  | "United Kingdom"
  | "Divided Kingdom"
  | "Exile"
  | "Return"
  | "Intertestamental"
  | "Christ"
  | "Church";

export interface WalkthroughStop {
  id: string;
  order: number;
  title: string;
  era: WalkthroughEra;
  year: number;                     // negative = BC, positive = AD
  locationId: string | null;        // id from locations.ts, or null
  fallbackLonLat?: [number, number]; // used when locationId is null
  passage: { book: string; chapter: number; verseStart?: number; verseEnd?: number };
  summary: string;
  highlight: string;                // a line of the BSB text
  highlightRef: string;             // where it stands
}

export const WALKTHROUGH: WalkthroughStop[] = [
  // Primeval
  { id: "creation", order: 1, title: "Creation", era: "Primeval", year: -4004, locationId: null, fallbackLonLat: [33.5,33], passage: { book: "Genesis", chapter: 1 }, summary: "God makes the world in six days and rests on the seventh.", highlight: "In the beginning God created the heavens and the earth.", highlightRef: "Genesis 1:1" },
  { id: "eden", order: 2, title: "The Garden of Eden", era: "Primeval", year: -4004, locationId: null, fallbackLonLat: [44.5,31.2], passage: { book: "Genesis", chapter: 2, verseStart: 8 }, summary: "God plants a garden in Eden and puts the man there to work it and keep it.", highlight: "And the LORD God planted a garden in Eden, in the east, where He placed the man He had formed.", highlightRef: "Genesis 2:8" },
  { id: "fall", order: 3, title: "The Fall", era: "Primeval", year: -4004, locationId: null, fallbackLonLat: [44.5,31.2], passage: { book: "Genesis", chapter: 3 }, summary: "The serpent tempts, Adam and Eve eat, and they are sent out of the garden. God tells the serpent that her offspring will crush his head.", highlight: "He will crush your head, and you will strike his heel.", highlightRef: "Genesis 3:15" },
  { id: "cain-abel", order: 4, title: "Cain and Abel", era: "Primeval", year: -3900, locationId: null, fallbackLonLat: [44.5,31.2], passage: { book: "Genesis", chapter: 4 }, summary: "Cain kills his brother Abel after God accepts Abel's offering and not his. It is the first murder.", highlight: "Sin is crouching at your door; it desires you, but you must master it.", highlightRef: "Genesis 4:7" },
  { id: "flood", order: 5, title: "The Flood", era: "Primeval", year: -2348, locationId: null, fallbackLonLat: [44.2,39.7], passage: { book: "Genesis", chapter: 7 }, summary: "Noah, his family and the animals ride out the flood in the ark.", highlight: "Then the LORD shut him in.", highlightRef: "Genesis 7:16" },
  { id: "noahic-covenant", order: 6, title: "The Rainbow Covenant", era: "Primeval", year: -2347, locationId: null, fallbackLonLat: [44.2,39.7], passage: { book: "Genesis", chapter: 9, verseStart: 8 }, summary: "God promises never to destroy the earth by flood again and gives the rainbow as the sign.", highlight: "I have set My rainbow in the clouds, and it will be a sign of the covenant between Me and the earth.", highlightRef: "Genesis 9:13" },
  { id: "babel", order: 7, title: "The Tower of Babel", era: "Primeval", year: -2200, locationId: "babylon", passage: { book: "Genesis", chapter: 11 }, summary: "People set out to build a tower to the heavens. God confuses their language and scatters them.", highlight: "Come, let Us go down and confuse their language, so that they will not understand one another’s speech.", highlightRef: "Genesis 11:7" },

  // Patriarchs
  { id: "abraham-called", order: 8, title: "Abraham Called", era: "Patriarchs", year: -2091, locationId: "haran", passage: { book: "Genesis", chapter: 12, verseStart: 1 }, summary: "God calls Abram to leave Haran and promises to bless every family on earth through him.", highlight: "I will make you into a great nation, and I will bless you", highlightRef: "Genesis 12:2" },
  { id: "abraham-covenant", order: 9, title: "The Abrahamic Covenant", era: "Patriarchs", year: -2085, locationId: "hebron", passage: { book: "Genesis", chapter: 15 }, summary: "God makes a covenant with Abram as he sleeps, and promises him descendants and a land.", highlight: "Abram believed the LORD, and it was credited to him as righteousness.", highlightRef: "Genesis 15:6" },
  { id: "isaac-born", order: 10, title: "Isaac Born", era: "Patriarchs", year: -2066, locationId: "beersheba", passage: { book: "Genesis", chapter: 21 }, summary: "Isaac is born when Abraham is 100 and Sarah is long past the age for children.", highlight: "Then Sarah said, “God has made me laugh, and everyone who hears of this will laugh with me.”", highlightRef: "Genesis 21:6" },
  { id: "binding-isaac", order: 11, title: "The Binding of Isaac", era: "Patriarchs", year: -2050, locationId: "jerusalem", passage: { book: "Genesis", chapter: 22 }, summary: "God tests Abraham in the land of Moriah, and a ram is offered in Isaac's place.", highlight: "Abraham answered, “God Himself will provide the lamb for the burnt offering, my son.” And the two walked on together.", highlightRef: "Genesis 22:8" },
  { id: "jacob-ladder", order: 12, title: "Jacob's Ladder", era: "Patriarchs", year: -1929, locationId: "bethel", passage: { book: "Genesis", chapter: 28, verseStart: 10 }, summary: "On the run from Esau, Jacob dreams of a stairway to heaven, and God repeats the promise made to Abraham.", highlight: "When Jacob woke up, he said, “Surely the LORD is in this place, and I was unaware of it.”", highlightRef: "Genesis 28:16" },
  { id: "joseph-egypt", order: 13, title: "Joseph in Egypt", era: "Patriarchs", year: -1898, locationId: "goshen", passage: { book: "Genesis", chapter: 37 }, summary: "Sold by his brothers, Joseph rises to be second to Pharaoh and keeps his family alive through a famine.", highlight: "As for you, what you intended against me for evil, God intended for good, in order to accomplish a day like this—to preserve the lives of many people.", highlightRef: "Genesis 50:20" },

  // Egypt & Exodus
  { id: "burning-bush", order: 14, title: "The Burning Bush", era: "Egypt & Exodus", year: -1446, locationId: "sinai", passage: { book: "Exodus", chapter: 3 }, summary: "God calls Moses from a bush that burns without burning up, and tells him His name.", highlight: "I AM WHO I AM. This is what you are to say to the Israelites: ‘I AM has sent me to you.’", highlightRef: "Exodus 3:14" },
  { id: "plagues", order: 15, title: "The Ten Plagues", era: "Egypt & Exodus", year: -1446, locationId: "goshen", passage: { book: "Exodus", chapter: 7 }, summary: "Ten plagues fall on Egypt. The last is the death of the firstborn.", highlight: "And the Egyptians will know that I am the LORD, when I stretch out My hand against Egypt and bring the Israelites out from among them.", highlightRef: "Exodus 7:5" },
  { id: "passover", order: 16, title: "The First Passover", era: "Egypt & Exodus", year: -1446, locationId: "goshen", passage: { book: "Exodus", chapter: 12 }, summary: "Blood on the doorposts marks the houses of Israel, and the destroyer passes over them.", highlight: "When I see the blood, I will pass over you.", highlightRef: "Exodus 12:13" },
  { id: "red-sea", order: 17, title: "Crossing the Red Sea", era: "Egypt & Exodus", year: -1446, locationId: "red-sea", passage: { book: "Exodus", chapter: 14 }, summary: "Israel walks through the sea on dry ground. Pharaoh's army follows and drowns.", highlight: "The LORD will fight for you; you need only to be still.", highlightRef: "Exodus 14:14" },
  { id: "sinai-law", order: 18, title: "The Law at Sinai", era: "Egypt & Exodus", year: -1446, locationId: "sinai", passage: { book: "Exodus", chapter: 19 }, summary: "At the mountain God gives Israel the Ten Commandments and the covenant.", highlight: "And unto Me you shall be a kingdom of priests and a holy nation.", highlightRef: "Exodus 19:6" },
  { id: "tabernacle", order: 19, title: "The Tabernacle Built", era: "Egypt & Exodus", year: -1445, locationId: "sinai", passage: { book: "Exodus", chapter: 40, verseStart: 34 }, summary: "The tabernacle is finished and the cloud of God's glory fills it.", highlight: "Then the cloud covered the Tent of Meeting, and the glory of the LORD filled the tabernacle.", highlightRef: "Exodus 40:34" },
  { id: "twelve-spies", order: 20, title: "The Twelve Spies", era: "Egypt & Exodus", year: -1445, locationId: "kadesh-barnea", passage: { book: "Numbers", chapter: 13 }, summary: "Ten of the twelve spies bring a bad report. Israel refuses to go in and spends forty years in the wilderness.", highlight: "But the men who had gone up with him replied, “We cannot go up against the people, for they are stronger than we are!”", highlightRef: "Numbers 13:31" },

  // Conquest
  { id: "jordan-crossing", order: 21, title: "Crossing the Jordan", era: "Conquest", year: -1406, locationId: "jericho", passage: { book: "Joshua", chapter: 3 }, summary: "The Jordan is in flood, but it stops when the priests step in with the ark, and Israel crosses.", highlight: "The priests carrying the ark of the covenant of the LORD stood firm on dry ground in the middle of the Jordan", highlightRef: "Joshua 3:17" },
  { id: "jericho-walls", order: 22, title: "The Walls of Jericho", era: "Conquest", year: -1406, locationId: "jericho", passage: { book: "Joshua", chapter: 6 }, summary: "Israel marches around the city for seven days. The priests blow seven horns, the people shout, and the walls come down.", highlight: "When they heard the blast of the horn, the people gave a great shout, and the wall collapsed.", highlightRef: "Joshua 6:20" },

  // Judges
  { id: "deborah", order: 23, title: "Deborah and Barak", era: "Judges", year: -1209, locationId: "tabor", passage: { book: "Judges", chapter: 4 }, summary: "Deborah, a prophet and judge, sends Barak against Sisera at Mount Tabor. Jael kills Sisera with a tent peg.", highlight: "From the heavens the stars fought; from their courses they fought against Sisera.", highlightRef: "Judges 5:20" },
  { id: "gideon", order: 24, title: "Gideon's Three Hundred", era: "Judges", year: -1162, locationId: "harod", passage: { book: "Judges", chapter: 7 }, summary: "God cuts Gideon's army to 300 men so that Israel can't claim the win, and Midian runs.", highlight: "Holding the torches in their left hands and the horns in their right hands, they shouted, “A sword for the LORD and for Gideon!”", highlightRef: "Judges 7:20" },
  { id: "ruth", order: 25, title: "Ruth and Boaz", era: "Judges", year: -1120, locationId: "bethlehem", passage: { book: "Ruth", chapter: 1 }, summary: "Ruth, a widow from Moab, stays with Naomi, marries Boaz, and becomes David's great-grandmother.", highlight: "Your people will be my people, and your God will be my God.", highlightRef: "Ruth 1:16" },

  // United Kingdom
  { id: "samuel", order: 26, title: "The Call of Samuel", era: "United Kingdom", year: -1105, locationId: "shiloh", passage: { book: "1 Samuel", chapter: 3 }, summary: "The boy Samuel hears God call his name in the night at Shiloh and grows up to be a prophet.", highlight: "And Samuel answered, “Speak, for Your servant is listening.”", highlightRef: "1 Samuel 3:10" },
  { id: "david-anointed", order: 27, title: "David Anointed", era: "United Kingdom", year: -1025, locationId: "bethlehem", passage: { book: "1 Samuel", chapter: 16 }, summary: "Samuel anoints Jesse's youngest son, a shepherd, as the next king.", highlight: "For man sees the outward appearance, but the LORD sees the heart.", highlightRef: "1 Samuel 16:7" },
  { id: "goliath", order: 28, title: "David and Goliath", era: "United Kingdom", year: -1020, locationId: "elah", passage: { book: "1 Samuel", chapter: 17 }, summary: "David kills the Philistine champion in the Valley of Elah with a sling and a stone.", highlight: "For the battle is the LORD’s, and He will give all of you into our hands.", highlightRef: "1 Samuel 17:47" },
  { id: "david-king", order: 29, title: "David Crowned over All Israel", era: "United Kingdom", year: -1003, locationId: "hebron", passage: { book: "2 Samuel", chapter: 5 }, summary: "Seven and a half years after Saul's death the elders of all Israel anoint David at Hebron. He then takes Jerusalem and makes it his city.", highlight: "And David became greater and greater, for the LORD God of Hosts was with him.", highlightRef: "2 Samuel 5:10" },
  { id: "davidic-covenant", order: 30, title: "The Davidic Covenant", era: "United Kingdom", year: -1003, locationId: "jerusalem", passage: { book: "2 Samuel", chapter: 7 }, summary: "God promises David that his house and throne will last forever.", highlight: "Your house and kingdom will endure forever before Me, and your throne will be established forever.", highlightRef: "2 Samuel 7:16" },
  { id: "solomon-temple", order: 31, title: "Solomon's Temple", era: "United Kingdom", year: -960, locationId: "jerusalem", passage: { book: "1 Kings", chapter: 8 }, summary: "Solomon brings in the ark, and the glory of the LORD fills the temple.", highlight: "I have indeed built You an exalted house, a place for You to dwell forever.", highlightRef: "1 Kings 8:13" },

  // Divided Kingdom
  { id: "kingdom-divides", order: 32, title: "The Kingdom Divides", era: "Divided Kingdom", year: -930, locationId: "shechem", passage: { book: "1 Kings", chapter: 12 }, summary: "Rehoboam refuses to lighten the load on the people at Shechem. The northern tribes leave and make Jeroboam king.", highlight: "What portion do we have in David, and what inheritance in the son of Jesse?", highlightRef: "1 Kings 12:16" },
  { id: "elijah-carmel", order: 33, title: "Elijah on Mount Carmel", era: "Divided Kingdom", year: -860, locationId: "carmel", passage: { book: "1 Kings", chapter: 18 }, summary: "Fire from heaven answers Elijah's prayer on Mount Carmel after the prophets of Baal get no answer.", highlight: "When all the people saw this, they fell facedown and said, “The LORD, He is God! The LORD, He is God!”", highlightRef: "1 Kings 18:39" },
  { id: "isaiah-call", order: 34, title: "Isaiah's Call", era: "Divided Kingdom", year: -740, locationId: "jerusalem", passage: { book: "Isaiah", chapter: 6 }, summary: "Isaiah sees the LORD on a throne in the year King Uzziah dies, and is sent to speak.", highlight: "Then I heard the voice of the Lord saying: “Whom shall I send? Who will go for Us?” And I said: “Here am I. Send me!”", highlightRef: "Isaiah 6:8" },
  { id: "samaria-falls", order: 35, title: "Samaria Falls", era: "Divided Kingdom", year: -722, locationId: "samaria", passage: { book: "2 Kings", chapter: 17 }, summary: "Assyria takes Samaria after a three-year siege and carries the northern kingdom away.", highlight: "All this happened because the people of Israel had sinned against the LORD their God", highlightRef: "2 Kings 17:7" },

  // Exile
  { id: "daniel-babylon", order: 36, title: "Daniel in Babylon", era: "Exile", year: -605, locationId: "babylon", passage: { book: "Daniel", chapter: 1 }, summary: "Daniel is taken to Babylon as a young man, refuses the king's food, and serves there until the Persians come.", highlight: "But Daniel made up his mind that he would not defile himself with the king’s food or wine.", highlightRef: "Daniel 1:8" },
  { id: "jerusalem-falls", order: 37, title: "Jerusalem Falls", era: "Exile", year: -586, locationId: "jerusalem", passage: { book: "2 Kings", chapter: 25 }, summary: "Nebuchadnezzar's army burns the temple and takes Judah to Babylon.", highlight: "He burned down the house of the LORD, the royal palace, and all the houses of Jerusalem—every significant building.", highlightRef: "2 Kings 25:9" },
  { id: "ezekiel-dry-bones", order: 38, title: "Dry Bones Live", era: "Exile", year: -585, locationId: "babylon", passage: { book: "Ezekiel", chapter: 37 }, summary: "Ezekiel speaks to a valley of dry bones and they stand up, a vast army.", highlight: "Son of man, can these bones come to life?", highlightRef: "Ezekiel 37:3" },

  // Return
  { id: "cyrus-decree", order: 39, title: "Cyrus's Decree", era: "Return", year: -538, locationId: "babylon", passage: { book: "Ezra", chapter: 1 }, summary: "Cyrus of Persia lets the exiles go home to rebuild the temple.", highlight: "Whoever among you belongs to His people, may his God be with him", highlightRef: "Ezra 1:3" },
  { id: "second-temple", order: 40, title: "The Second Temple", era: "Return", year: -516, locationId: "jerusalem", passage: { book: "Ezra", chapter: 6, verseStart: 15 }, summary: "Seventy years after the first temple burned, the second is finished in Jerusalem.", highlight: "They finished building according to the command of the God of Israel and the decrees of Cyrus, Darius, and Artaxerxes, kings of Persia.", highlightRef: "Ezra 6:14" },
  { id: "nehemiah-walls", order: 41, title: "Nehemiah Rebuilds the Walls", era: "Return", year: -445, locationId: "jerusalem", passage: { book: "Nehemiah", chapter: 6, verseStart: 15 }, summary: "Jerusalem's walls are rebuilt in 52 days in spite of threats from the neighbors.", highlight: "When all our enemies heard about this, all the surrounding nations were afraid and disheartened, for they realized that this task had been accomplished by our God.", highlightRef: "Nehemiah 6:16" },
  { id: "malachi", order: 42, title: "Malachi", era: "Return", year: -430, locationId: "jerusalem", passage: { book: "Malachi", chapter: 4 }, summary: "The last book of the prophets promises a messenger who will prepare the way.", highlight: "Behold, I will send My messenger, who will prepare the way before Me.", highlightRef: "Malachi 3:1" },

  // Christ
  { id: "annunciation", order: 43, title: "The Annunciation", era: "Christ", year: -5, locationId: "nazareth", passage: { book: "Luke", chapter: 1, verseStart: 26 }, summary: "Gabriel tells Mary, a virgin in Nazareth, that she will have a son who will reign forever.", highlight: "For no word from God will ever fail.", highlightRef: "Luke 1:37" },
  { id: "jesus-born", order: 44, title: "Jesus Born in Bethlehem", era: "Christ", year: -4, locationId: "bethlehem", passage: { book: "Luke", chapter: 2, verseStart: 1 }, summary: "A census brings Joseph and Mary to Bethlehem, where Jesus is born and laid in a manger.", highlight: "Today in the city of David a Savior has been born to you. He is Christ the Lord!", highlightRef: "Luke 2:11" },
  { id: "baptism", order: 45, title: "The Baptism of Jesus", era: "Christ", year: 27, locationId: "jericho", passage: { book: "Matthew", chapter: 3, verseStart: 13 }, summary: "John baptizes Jesus in the Jordan. The Spirit comes down like a dove and a voice speaks from heaven.", highlight: "And a voice from heaven said, “This is My beloved Son, in whom I am well pleased!”", highlightRef: "Matthew 3:17" },
  { id: "wilderness", order: 46, title: "The Temptation", era: "Christ", year: 27, locationId: "jericho", passage: { book: "Matthew", chapter: 4 }, summary: "After forty days without food Jesus is tempted three times, and answers each time from Deuteronomy.", highlight: "But Jesus answered, “It is written: ‘Man shall not live on bread alone, but on every word that comes from the mouth of God.’”", highlightRef: "Matthew 4:4" },
  { id: "sermon-mount", order: 47, title: "Sermon on the Mount", era: "Christ", year: 28, locationId: "capernaum", passage: { book: "Matthew", chapter: 5 }, summary: "Jesus teaches the crowds on a mountainside in Galilee, starting with the Beatitudes.", highlight: "You are the light of the world. A city on a hill cannot be hidden.", highlightRef: "Matthew 5:14" },
  { id: "storm-stilled", order: 48, title: "The Storm Stilled", era: "Christ", year: 29, locationId: "sea-galilee", passage: { book: "Mark", chapter: 4, verseStart: 35 }, summary: "A storm fills the boat while Jesus sleeps. He tells it to stop, and it does.", highlight: "“Silence!” He commanded. “Be still!”", highlightRef: "Mark 4:39" },
  { id: "feeding-5000", order: 49, title: "The Feeding of the 5,000", era: "Christ", year: 29, locationId: "sea-galilee", passage: { book: "John", chapter: 6 }, summary: "Five loaves and two fish feed five thousand men, with twelve baskets left over.", highlight: "I am the bread of life. Whoever comes to Me will never hunger, and whoever believes in Me will never thirst.", highlightRef: "John 6:35" },
  { id: "transfiguration", order: 50, title: "The Transfiguration", era: "Christ", year: 29, locationId: "tabor", passage: { book: "Matthew", chapter: 17 }, summary: "On a high mountain, Tabor by tradition, Jesus' face shines like the sun, and Moses and Elijah appear.", highlight: "This is My beloved Son, in whom I am well pleased. Listen to Him!", highlightRef: "Matthew 17:5" },
  { id: "triumphal-entry", order: 51, title: "The Triumphal Entry", era: "Christ", year: 30, locationId: "jerusalem", passage: { book: "Matthew", chapter: 21 }, summary: "Jesus rides into Jerusalem on a donkey while the crowd shouts Hosanna.", highlight: "Blessed is He who comes in the name of the Lord!", highlightRef: "Matthew 21:9" },
  { id: "last-supper", order: 52, title: "The Last Supper", era: "Christ", year: 30, locationId: "jerusalem", passage: { book: "Luke", chapter: 22, verseStart: 14 }, summary: "Jesus shares the Passover meal with the apostles in an upper room the night before He dies.", highlight: "This cup is the new covenant in My blood, which is poured out for you.", highlightRef: "Luke 22:20" },
  { id: "crucifixion", order: 53, title: "The Crucifixion", era: "Christ", year: 30, locationId: "jerusalem", passage: { book: "Luke", chapter: 23, verseStart: 33 }, summary: "Jesus is crucified between two criminals at the place called the Skull.", highlight: "Then Jesus said, “Father, forgive them, for they do not know what they are doing.”", highlightRef: "Luke 23:34" },
  { id: "resurrection", order: 54, title: "The Resurrection", era: "Christ", year: 30, locationId: "jerusalem", passage: { book: "Luke", chapter: 24 }, summary: "On the first day of the week the women find the tomb empty, and two men in shining clothes tell them why.", highlight: "He is not here; He has risen!", highlightRef: "Luke 24:6" },
  { id: "great-commission", order: 55, title: "The Great Commission", era: "Christ", year: 30, locationId: "sea-galilee", passage: { book: "Matthew", chapter: 28, verseStart: 16 }, summary: "Jesus meets the eleven on a mountain in Galilee and sends them to all nations.", highlight: "Therefore go and make disciples of all nations", highlightRef: "Matthew 28:19" },

  // Church
  { id: "pentecost", order: 56, title: "Pentecost", era: "Church", year: 30, locationId: "jerusalem", passage: { book: "Acts", chapter: 2 }, summary: "The Spirit comes with a sound like wind and tongues of fire. Peter preaches and about 3,000 are baptized.", highlight: "God has raised this Jesus to life, to which we are all witnesses.", highlightRef: "Acts 2:32" },
  { id: "stephen", order: 57, title: "Stephen Martyred", era: "Church", year: 34, locationId: "jerusalem", passage: { book: "Acts", chapter: 7 }, summary: "Stephen speaks before the Sanhedrin and is stoned, the first Christian to die for the faith. Saul looks on and approves.", highlight: "Falling on his knees, he cried out in a loud voice, “Lord, do not hold this sin against them.”", highlightRef: "Acts 7:60" },
  { id: "saul-converted", order: 58, title: "Saul Converted", era: "Church", year: 34, locationId: "damascus", passage: { book: "Acts", chapter: 9 }, summary: "Saul is on his way to Damascus to arrest believers when Jesus stops him.", highlight: "He fell to the ground and heard a voice say to him, “Saul, Saul, why do you persecute Me?”", highlightRef: "Acts 9:4" },
  { id: "jerusalem-council", order: 59, title: "The Jerusalem Council", era: "Church", year: 49, locationId: "jerusalem", passage: { book: "Acts", chapter: 15 }, summary: "The apostles and elders agree that Gentile believers don't have to be circumcised.", highlight: "On the contrary, we believe it is through the grace of the Lord Jesus that we are saved, just as they are.", highlightRef: "Acts 15:11" },
  { id: "paul-athens", order: 60, title: "Paul at the Areopagus", era: "Church", year: 51, locationId: "athens", passage: { book: "Acts", chapter: 17, verseStart: 22 }, summary: "Paul speaks to the philosophers on the Areopagus, starts from an altar to an unknown god, and quotes their own poets.", highlight: "‘For in Him we live and move and have our being.’ As some of your own poets have said, ‘We are His offspring.’", highlightRef: "Acts 17:28" },
  { id: "paul-ephesus", order: 61, title: "Paul at Ephesus", era: "Church", year: 54, locationId: "ephesus", passage: { book: "Acts", chapter: 19 }, summary: "Paul teaches every day for two years in the lecture hall of Tyrannus.", highlight: "This continued for two years, so that everyone who lived in the province of Asia, Jews and Greeks alike, heard the word of the Lord.", highlightRef: "Acts 19:10" },
  { id: "paul-rome", order: 62, title: "Paul in Rome", era: "Church", year: 60, locationId: "rome", passage: { book: "Acts", chapter: 28, verseStart: 16 }, summary: "Paul reaches Rome as a prisoner and for two years receives everyone who comes to him.", highlight: "Boldly and freely he proclaimed the kingdom of God and taught about the Lord Jesus Christ.", highlightRef: "Acts 28:31" },
  { id: "patmos", order: 63, title: "Revelation on Patmos", era: "Church", year: 95, locationId: "patmos", passage: { book: "Revelation", chapter: 1 }, summary: "John, exiled on the island of Patmos, sees the risen Christ among seven lampstands.", highlight: "“I am the Alpha and the Omega,” says the Lord God, who is and was and is to come—the Almighty.", highlightRef: "Revelation 1:8" },
  { id: "new-creation", order: 64, title: "A New Heaven and a New Earth", era: "Church", year: 95, locationId: null, fallbackLonLat: [35.2137,31.7683], passage: { book: "Revelation", chapter: 21 }, summary: "The vision ends with a new heaven, a new earth and a city that needs no sun.", highlight: "And the One seated on the throne said, “Behold, I make all things new.”", highlightRef: "Revelation 21:5" },
];

export const ERA_ORDER: WalkthroughEra[] = [
  "Primeval",
  "Patriarchs",
  "Egypt & Exodus",
  "Conquest",
  "Judges",
  "United Kingdom",
  "Divided Kingdom",
  "Exile",
  "Return",
  "Intertestamental",
  "Christ",
  "Church",
];

export const ERA_COLORS: Record<WalkthroughEra, string> = {
  Primeval: "#78350F",
  Patriarchs: "#92400E",
  "Egypt & Exodus": "#713F12",
  Conquest: "#7F1D1D",
  Judges: "#57534E",
  "United Kingdom": "#1E3A5F",
  "Divided Kingdom": "#1E40AF",
  Exile: "#3F3B37",
  Return: "#6B21A8",
  Intertestamental: "#A8A29E",
  Christ: "#D97706",
  Church: "#0F766E",
};
