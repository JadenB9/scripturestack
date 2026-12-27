/**
 * Periods, events and covenants for the timeline. Years are the traditional
 * ones, negative for BC. Before David most are approximate, and the years
 * before Abraham are Ussher's reckoning from the ages in Genesis.
 */

export type TimelineEpoch = {
  id: string;
  name: string;
  startYear: number;
  endYear: number;
  description: string;
};

export const EPOCHS: TimelineEpoch[] = [
  { id: "patriarchs", name: "Patriarchs", startYear: -2100, endYear: -1876, description: "Abraham, Isaac and Jacob." },
  { id: "egypt-exodus", name: "Egypt and Exodus", startYear: -1876, endYear: -1400, description: "Joseph in Egypt, then Moses and the way out." },
  { id: "conquest", name: "Conquest", startYear: -1400, endYear: -1350, description: "Joshua takes the land and divides it." },
  { id: "judges", name: "Judges", startYear: -1350, endYear: -1050, description: "No king yet, and one rescue after another." },
  { id: "united-kingdom", name: "One kingdom", startYear: -1050, endYear: -930, description: "Saul, David and Solomon." },
  { id: "divided-kingdom", name: "Two kingdoms", startYear: -930, endYear: -722, description: "Israel in the north, Judah in the south." },
  { id: "judah-alone", name: "Judah alone", startYear: -722, endYear: -586, description: "Judah is left after Assyria takes the north." },
  { id: "exile", name: "Exile", startYear: -586, endYear: -538, description: "Judah in Babylon." },
  { id: "return", name: "Return", startYear: -538, endYear: -400, description: "The temple and the walls are rebuilt." },
  { id: "intertestamental", name: "Between the Testaments", startYear: -400, endYear: -4, description: "Persians, Greeks, Maccabees and Romans. No book of the Hebrew Bible tells of these years." },
  { id: "nt-era", name: "New Testament", startYear: -4, endYear: 100, description: "The life of Jesus and the first churches." },
];

export type TimelineEvent = {
  id: string;
  name: string;
  year: number;
  epochId: string;
  importance: 1 | 2 | 3; // 3 shows at every zoom level
  passage: { book: string; chapter: number; verseStart?: number };
  description: string;
  /** id in locations.ts */
  locationId?: string;
};

export const TIMELINE_EVENTS: TimelineEvent[] = [
  { id: "creation", name: "Creation", year: -4004, epochId: "patriarchs", importance: 3, passage: { book: "Genesis", chapter: 1 }, description: "“In the beginning God created the heavens and the earth.” The year is Archbishop Ussher's, reckoned in 1650 from the ages in Genesis." },
  { id: "fall", name: "The Fall", year: -4004, epochId: "patriarchs", importance: 2, passage: { book: "Genesis", chapter: 3 }, description: "Adam and Eve eat the forbidden fruit and are sent out of the garden." },
  { id: "cain-abel", name: "Cain and Abel", year: -3900, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 4 }, description: "Cain kills his brother after God accepts Abel's offering and not his." },
  { id: "enoch", name: "Enoch walks with God", year: -3300, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 5, verseStart: 24 }, description: "“Enoch walked with God, and then he was no more, because God had taken him away.”" },
  { id: "flood", name: "The Flood", year: -2348, epochId: "patriarchs", importance: 2, passage: { book: "Genesis", chapter: 7 }, description: "Noah, his family and the animals are kept safe in the ark." },
  { id: "babel", name: "Tower of Babel", year: -2200, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 11 }, description: "Languages are confused and the peoples scattered." },
  { id: "abraham-called", name: "Abraham called", year: -2091, epochId: "patriarchs", importance: 3, passage: { book: "Genesis", chapter: 12, verseStart: 1 }, description: "God calls Abram to leave his country and promises to make him a great nation.", locationId: "haran" },
  { id: "abraham-lot-separate", name: "Abraham and Lot separate", year: -2080, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 13 }, description: "Lot chooses the well-watered plain of the Jordan. Abram settles by the oaks of Mamre at Hebron.", locationId: "hebron" },
  { id: "sodom-gomorrah", name: "Sodom and Gomorrah destroyed", year: -2067, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 19 }, description: "Fire falls on the cities of the plain. Lot gets away; his wife looks back." },
  { id: "isaac-born", name: "Isaac born", year: -2066, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 21 }, description: "Isaac is born when Abraham is 100.", locationId: "beersheba" },
  { id: "binding-isaac", name: "The binding of Isaac", year: -2050, epochId: "patriarchs", importance: 2, passage: { book: "Genesis", chapter: 22 }, description: "God tests Abraham in the land of Moriah and provides a ram.", locationId: "jerusalem" },
  { id: "jacob-esau", name: "Jacob and Esau born", year: -2006, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 25, verseStart: 24 }, description: "Twins are born to Isaac and Rebekah. Esau later sells his birthright for a bowl of stew." },
  { id: "jacobs-ladder", name: "Jacob's dream at Bethel", year: -1929, epochId: "patriarchs", importance: 1, passage: { book: "Genesis", chapter: 28, verseStart: 12 }, description: "Jacob dreams of a stairway to heaven while running from Esau.", locationId: "bethel" },
  { id: "jacob-wrestles", name: "Jacob wrestles with God", year: -1909, epochId: "patriarchs", importance: 2, passage: { book: "Genesis", chapter: 32, verseStart: 24 }, description: "Jacob wrestles until daybreak at the Jabbok and is given the name Israel." },
  { id: "joseph-egypt", name: "Joseph sold into Egypt", year: -1898, epochId: "egypt-exodus", importance: 1, passage: { book: "Genesis", chapter: 37 }, description: "Joseph's brothers sell him to traders going to Egypt." },
  { id: "joseph-ruler", name: "Joseph becomes ruler of Egypt", year: -1885, epochId: "egypt-exodus", importance: 1, passage: { book: "Genesis", chapter: 41, verseStart: 41 }, description: "Pharaoh puts Joseph in charge of the whole land of Egypt.", locationId: "goshen" },
  { id: "israel-enters-egypt", name: "Jacob's family enters Egypt", year: -1876, epochId: "egypt-exodus", importance: 1, passage: { book: "Genesis", chapter: 46 }, description: "Seventy people go down to Egypt, counting Joseph's family.", locationId: "goshen" },
  { id: "moses-born", name: "Moses born", year: -1526, epochId: "egypt-exodus", importance: 1, passage: { book: "Exodus", chapter: 2 }, description: "His mother hides him in a basket among the reeds, and Pharaoh's daughter finds him." },
  { id: "burning-bush", name: "The burning bush", year: -1446, epochId: "egypt-exodus", importance: 2, passage: { book: "Exodus", chapter: 3 }, description: "God sends Moses to Pharaoh and tells him His name: “I AM WHO I AM.”", locationId: "sinai" },
  { id: "ten-plagues", name: "Ten plagues on Egypt", year: -1446, epochId: "egypt-exodus", importance: 2, passage: { book: "Exodus", chapter: 7 }, description: "Blood, frogs, gnats, flies, livestock disease, boils, hail, locusts, darkness, and the death of the firstborn." },
  { id: "exodus", name: "The Exodus", year: -1446, epochId: "egypt-exodus", importance: 3, passage: { book: "Exodus", chapter: 12 }, description: "The first Passover, and Israel leaves Egypt. The year follows 1 Kings 6:1; many historians prefer a date in the 1200s BC.", locationId: "goshen" },
  { id: "red-sea-crossing", name: "Red Sea crossing", year: -1446, epochId: "egypt-exodus", importance: 2, passage: { book: "Exodus", chapter: 14 }, description: "Israel crosses on dry ground, and the sea closes over Pharaoh's army.", locationId: "red-sea" },
  { id: "sinai", name: "Law given at Sinai", year: -1446, epochId: "egypt-exodus", importance: 3, passage: { book: "Exodus", chapter: 19 }, description: "The covenant, the Ten Commandments, and the plan of the tabernacle.", locationId: "sinai" },
  { id: "golden-calf", name: "The golden calf", year: -1446, epochId: "egypt-exodus", importance: 1, passage: { book: "Exodus", chapter: 32 }, description: "Israel makes an idol while Moses is on the mountain. About three thousand die." },
  { id: "twelve-spies", name: "Twelve spies sent into Canaan", year: -1445, epochId: "egypt-exodus", importance: 1, passage: { book: "Numbers", chapter: 13 }, description: "Only Joshua and Caleb trust that the land can be taken. The rest of that generation dies in the wilderness.", locationId: "kadesh-barnea" },
  { id: "death-of-moses", name: "Death of Moses", year: -1406, epochId: "egypt-exodus", importance: 1, passage: { book: "Deuteronomy", chapter: 34 }, description: "Moses sees the land from Mount Nebo and dies there. Joshua leads Israel in." },
  { id: "jordan-crossing", name: "Israel crosses the Jordan", year: -1406, epochId: "conquest", importance: 2, passage: { book: "Joshua", chapter: 3 }, description: "The river stops and the people cross on dry ground.", locationId: "jericho" },
  { id: "conquest-jericho", name: "Conquest of Jericho", year: -1406, epochId: "conquest", importance: 2, passage: { book: "Joshua", chapter: 6 }, description: "The walls fall on the seventh day.", locationId: "jericho" },
  { id: "sun-stands-still", name: "Sun stands still at Gibeon", year: -1405, epochId: "conquest", importance: 1, passage: { book: "Joshua", chapter: 10, verseStart: 12 }, description: "Joshua asks for the sun to stand still over Gibeon until the battle is won." },
  { id: "land-divided", name: "Land divided among the tribes", year: -1399, epochId: "conquest", importance: 1, passage: { book: "Joshua", chapter: 14 }, description: "Each tribe is given its part of the land by lot." },
  { id: "covenant-shechem", name: "Covenant renewal at Shechem", year: -1390, epochId: "conquest", importance: 2, passage: { book: "Joshua", chapter: 24 }, description: "Joshua gathers the tribes: “As for me and my house, we will serve the LORD!”", locationId: "shechem" },
  { id: "judges-begin", name: "Cycles of the Judges begin", year: -1350, epochId: "judges", importance: 1, passage: { book: "Judges", chapter: 2, verseStart: 11 }, description: "Israel turns to other gods, is oppressed, cries out, and is rescued by a judge, again and again." },
  { id: "deborah-barak", name: "Deborah and Barak defeat Sisera", year: -1209, epochId: "judges", importance: 1, passage: { book: "Judges", chapter: 4 }, description: "Deborah sends Barak against the Canaanite army. Jael kills its commander.", locationId: "tabor" },
  { id: "gideon", name: "Gideon's 300 defeat Midian", year: -1162, epochId: "judges", importance: 1, passage: { book: "Judges", chapter: 7 }, description: "Three hundred men with horns, jars and torches rout the camp of Midian.", locationId: "harod" },
  { id: "samson", name: "Samson judges Israel", year: -1075, epochId: "judges", importance: 1, passage: { book: "Judges", chapter: 14 }, description: "Samson fights the Philistines alone, and brings down their temple on himself and on them." },
  { id: "ruth-boaz", name: "Ruth and Boaz", year: -1100, epochId: "judges", importance: 1, passage: { book: "Ruth", chapter: 4 }, description: "Ruth, a widow from Moab, marries Boaz and becomes the great-grandmother of David.", locationId: "bethlehem" },
  { id: "samuel", name: "Samuel anoints Saul", year: -1050, epochId: "united-kingdom", importance: 1, passage: { book: "1 Samuel", chapter: 10 }, description: "Israel's first king." },
  { id: "david-goliath", name: "David defeats Goliath", year: -1020, epochId: "united-kingdom", importance: 1, passage: { book: "1 Samuel", chapter: 17 }, description: "David kills the Philistine champion with a sling and a stone.", locationId: "elah" },
  { id: "david-crowned", name: "David crowned over Israel", year: -1010, epochId: "united-kingdom", importance: 2, passage: { book: "2 Samuel", chapter: 5 }, description: "David is king in Hebron over Judah, and seven and a half years later over all Israel. He reigns forty years.", locationId: "hebron" },
  { id: "ark-to-jerusalem", name: "Ark brought to Jerusalem", year: -1005, epochId: "united-kingdom", importance: 1, passage: { book: "2 Samuel", chapter: 6 }, description: "David dances before the LORD as the ark comes into the city.", locationId: "jerusalem" },
  { id: "davidic-covenant", name: "Davidic Covenant", year: -1003, epochId: "united-kingdom", importance: 3, passage: { book: "2 Samuel", chapter: 7 }, description: "God promises: “your throne will be established forever.”", locationId: "jerusalem" },
  { id: "solomon-wisdom", name: "Solomon asks for wisdom", year: -970, epochId: "united-kingdom", importance: 1, passage: { book: "1 Kings", chapter: 3, verseStart: 9 }, description: "Offered anything he wants, Solomon asks for an understanding heart to judge the people." },
  { id: "temple-built", name: "Solomon's Temple completed", year: -960, epochId: "united-kingdom", importance: 2, passage: { book: "1 Kings", chapter: 8 }, description: "The glory of the LORD fills the temple.", locationId: "jerusalem" },
  { id: "proverbs-written", name: "Solomon's proverbs and songs", year: -950, epochId: "united-kingdom", importance: 1, passage: { book: "1 Kings", chapter: 4, verseStart: 32 }, description: "Solomon is credited with 3,000 proverbs and 1,005 songs." },
  { id: "kingdom-divided", name: "Kingdom divides", year: -930, epochId: "divided-kingdom", importance: 2, passage: { book: "1 Kings", chapter: 12 }, description: "Rehoboam keeps Judah and Benjamin. Jeroboam becomes king of the northern tribes.", locationId: "shechem" },
  { id: "ahab-jezebel", name: "Ahab and Jezebel reign", year: -874, epochId: "divided-kingdom", importance: 1, passage: { book: "1 Kings", chapter: 16, verseStart: 30 }, description: "Ahab does more evil than every king before him, and builds a temple for Baal in Samaria.", locationId: "samaria" },
  { id: "elijah", name: "Elijah on Mount Carmel", year: -860, epochId: "divided-kingdom", importance: 1, passage: { book: "1 Kings", chapter: 18 }, description: "Fire falls on Elijah's altar and the people cry out, “The LORD, He is God!”", locationId: "carmel" },
  { id: "elisha", name: "Elisha succeeds Elijah", year: -848, epochId: "divided-kingdom", importance: 1, passage: { book: "2 Kings", chapter: 2 }, description: "Elijah goes up in a whirlwind, and Elisha picks up his cloak." },
  { id: "jonah", name: "Jonah sent to Nineveh", year: -780, epochId: "divided-kingdom", importance: 1, passage: { book: "Jonah", chapter: 1 }, description: "Jonah runs the other way, is swallowed by a great fish, and then preaches. Nineveh repents.", locationId: "nineveh" },
  { id: "amos-hosea", name: "Amos and Hosea prophesy", year: -760, epochId: "divided-kingdom", importance: 1, passage: { book: "Amos", chapter: 1 }, description: "Amos speaks against injustice, and Hosea against Israel's unfaithfulness." },
  { id: "isaiah-call", name: "Isaiah's call", year: -740, epochId: "divided-kingdom", importance: 1, passage: { book: "Isaiah", chapter: 6 }, description: "Isaiah hears the Lord ask, “Whom shall I send? Who will go for Us?”", locationId: "jerusalem" },
  { id: "samaria-falls", name: "Samaria falls to Assyria", year: -722, epochId: "judah-alone", importance: 2, passage: { book: "2 Kings", chapter: 17 }, description: "Assyria carries off the northern kingdom.", locationId: "samaria" },
  { id: "hezekiah-sennacherib", name: "Sennacherib turns back from Jerusalem", year: -701, epochId: "judah-alone", importance: 1, passage: { book: "2 Kings", chapter: 19 }, description: "Hezekiah prays, and 185,000 of the Assyrian army die in one night.", locationId: "jerusalem" },
  { id: "josiahs-reforms", name: "Josiah finds the Book of the Law", year: -622, epochId: "judah-alone", importance: 2, passage: { book: "2 Kings", chapter: 22 }, description: "A scroll of the Law, often thought to be Deuteronomy, turns up in the temple. Josiah tears his robes and clears out the idols.", locationId: "jerusalem" },
  { id: "jeremiah-begins", name: "Jeremiah begins prophesying", year: -627, epochId: "judah-alone", importance: 1, passage: { book: "Jeremiah", chapter: 1 }, description: "Jeremiah is called while still young, and warns Judah for forty years.", locationId: "jerusalem" },
  { id: "daniel-deported", name: "Daniel taken to Babylon", year: -605, epochId: "exile", importance: 1, passage: { book: "Daniel", chapter: 1 }, description: "The first captives are taken to Babylon.", locationId: "babylon" },
  { id: "ezekiel-vision", name: "Ezekiel's vision of God's glory", year: -593, epochId: "exile", importance: 1, passage: { book: "Ezekiel", chapter: 1 }, description: "By the River Kebar in Babylonia, Ezekiel sees the glory of the LORD on a throne above the living creatures." },
  { id: "jerusalem-falls", name: "Jerusalem falls to Babylon", year: -586, epochId: "exile", importance: 2, passage: { book: "2 Kings", chapter: 25 }, description: "The temple is burned and the people of Judah are taken away.", locationId: "jerusalem" },
  { id: "fiery-furnace", name: "The fiery furnace", year: -580, epochId: "exile", importance: 1, passage: { book: "Daniel", chapter: 3 }, description: "Shadrach, Meshach and Abednego won't bow to the image. A fourth man is seen with them in the fire.", locationId: "babylon" },
  { id: "dry-bones", name: "Ezekiel's valley of dry bones", year: -585, epochId: "exile", importance: 1, passage: { book: "Ezekiel", chapter: 37 }, description: "God promises to bring Israel back to life and back to its land." },
  { id: "lions-den", name: "Daniel in the lions' den", year: -539, epochId: "exile", importance: 1, passage: { book: "Daniel", chapter: 6 }, description: "Daniel goes on praying in spite of the king's decree, and the lions don't touch him.", locationId: "babylon" },
  { id: "return-cyrus", name: "Cyrus's decree — return from exile", year: -538, epochId: "return", importance: 2, passage: { book: "Ezra", chapter: 1 }, description: "The king of Persia sends the exiles home to build the temple again.", locationId: "babylon" },
  { id: "temple-rebuilt", name: "Second temple dedicated", year: -516, epochId: "return", importance: 1, passage: { book: "Ezra", chapter: 6, verseStart: 15 }, description: "The temple is finished seventy years after the first one burned.", locationId: "jerusalem" },
  { id: "esther", name: "Esther saves her people", year: -473, epochId: "return", importance: 1, passage: { book: "Esther", chapter: 4, verseStart: 14 }, description: "Esther risks her life to stop Haman's plan. The feast of Purim remembers it." },
  { id: "ezra-returns", name: "Ezra brings the Law to Jerusalem", year: -458, epochId: "return", importance: 1, passage: { book: "Ezra", chapter: 7 }, description: "Ezra, a priest and scribe, brings another group home and teaches the Law.", locationId: "jerusalem" },
  { id: "nehemiah-walls", name: "Nehemiah rebuilds Jerusalem's walls", year: -445, epochId: "return", importance: 1, passage: { book: "Nehemiah", chapter: 2 }, description: "The king's cupbearer gets leave to go, and the walls are up in 52 days.", locationId: "jerusalem" },
  { id: "malachi", name: "Malachi", year: -430, epochId: "return", importance: 1, passage: { book: "Malachi", chapter: 1 }, description: "The last of the prophets in the Old Testament." },
  { id: "jesus-born", name: "Jesus born in Bethlehem", year: -4, epochId: "nt-era", importance: 3, passage: { book: "Luke", chapter: 2 }, description: "Born while Herod the Great is king, so before Herod's death in 4 BC.", locationId: "bethlehem" },
  { id: "john-baptist-born", name: "John the Baptist born", year: -5, epochId: "nt-era", importance: 1, passage: { book: "Luke", chapter: 1, verseStart: 57 }, description: "Born to Zechariah and Elizabeth in their old age." },
  { id: "jesus-ministry", name: "Jesus baptized", year: 27, epochId: "nt-era", importance: 2, passage: { book: "Matthew", chapter: 3 }, description: "John baptizes Jesus in the Jordan.", locationId: "jericho" },
  { id: "temptation", name: "Temptation in the wilderness", year: 27, epochId: "nt-era", importance: 1, passage: { book: "Matthew", chapter: 4 }, description: "Forty days in the wilderness, and three temptations." },
  { id: "sermon-mount", name: "Sermon on the Mount", year: 28, epochId: "nt-era", importance: 2, passage: { book: "Matthew", chapter: 5 }, description: "The Beatitudes, the Lord's Prayer, and the house built on the rock.", locationId: "sea-galilee" },
  { id: "feeding-5000", name: "Feeding the 5,000", year: 29, epochId: "nt-era", importance: 1, passage: { book: "John", chapter: 6 }, description: "Five loaves and two fish, with twelve baskets left over.", locationId: "sea-galilee" },
  { id: "transfiguration", name: "The Transfiguration", year: 29, epochId: "nt-era", importance: 1, passage: { book: "Matthew", chapter: 17 }, description: "Jesus' face shines like the sun, and Moses and Elijah appear with Him.", locationId: "tabor" },
  { id: "lazarus", name: "Raising of Lazarus", year: 30, epochId: "nt-era", importance: 1, passage: { book: "John", chapter: 11 }, description: "Lazarus has been dead four days when Jesus calls him out of the tomb at Bethany, near Jerusalem.", locationId: "jerusalem" },
  { id: "triumphal-entry", name: "Triumphal entry into Jerusalem", year: 30, epochId: "nt-era", importance: 1, passage: { book: "Matthew", chapter: 21 }, description: "Jesus rides into the city on a donkey while the crowd shouts Hosanna.", locationId: "jerusalem" },
  { id: "last-supper", name: "The Last Supper", year: 30, epochId: "nt-era", importance: 2, passage: { book: "Luke", chapter: 22 }, description: "Jesus eats the Passover with the apostles and gives them the bread and the cup.", locationId: "jerusalem" },
  { id: "crucifixion", name: "Crucifixion and resurrection", year: 30, epochId: "nt-era", importance: 3, passage: { book: "Luke", chapter: 23 }, description: "Jesus is crucified under Pontius Pilate, and on the third day the tomb is empty. The year is either 30 or 33.", locationId: "jerusalem" },
  { id: "pentecost", name: "Pentecost", year: 30, epochId: "nt-era", importance: 3, passage: { book: "Acts", chapter: 2 }, description: "The Spirit comes on the disciples, and about three thousand people are baptized.", locationId: "jerusalem" },
  { id: "ascension", name: "Ascension of Jesus", year: 30, epochId: "nt-era", importance: 2, passage: { book: "Acts", chapter: 1, verseStart: 9 }, description: "Jesus is taken up from the Mount of Olives while the apostles watch.", locationId: "jerusalem" },
  { id: "stephen-martyred", name: "Stephen martyred", year: 34, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 7, verseStart: 54 }, description: "Stephen is stoned outside the city. The witnesses lay their coats at Saul's feet.", locationId: "jerusalem" },
  { id: "paul-converted", name: "Paul converted on the Damascus road", year: 34, epochId: "nt-era", importance: 2, passage: { book: "Acts", chapter: 9 }, description: "Saul hears a voice on the road: “Saul, Saul, why do you persecute Me?”", locationId: "damascus" },
  { id: "cornelius", name: "Peter and Cornelius", year: 40, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 10 }, description: "Peter goes to the house of a Roman centurion, and the Spirit comes on everyone there.", locationId: "caesarea" },
  { id: "paul-first-journey", name: "Paul's first missionary journey", year: 46, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 13 }, description: "Paul and Barnabas go from Antioch to Cyprus and southern Galatia.", locationId: "antioch-syria" },
  { id: "jerusalem-council", name: "Jerusalem Council", year: 49, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 15 }, description: "The apostles agree that Gentile believers don't have to keep the law of Moses.", locationId: "jerusalem" },
  { id: "paul-in-corinth", name: "Paul in Corinth", year: 50, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 18 }, description: "Paul stays eighteen months. 1 Thessalonians, perhaps his oldest letter we have, was probably written here.", locationId: "corinth" },
  { id: "paul-in-ephesus", name: "Paul in Ephesus", year: 54, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 19 }, description: "Paul teaches in the hall of Tyrannus for two years, and writes 1 Corinthians.", locationId: "ephesus" },
  { id: "paul-writes-romans", name: "Paul writes Romans", year: 57, epochId: "nt-era", importance: 1, passage: { book: "Romans", chapter: 1 }, description: "Paul writes to Rome, most likely from Corinth, before he has ever been there.", locationId: "corinth" },
  { id: "paul-arrested", name: "Paul arrested in Jerusalem", year: 57, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 21, verseStart: 30 }, description: "A riot in the temple courts ends with Paul in Roman custody.", locationId: "jerusalem" },
  { id: "paul-reaches-rome", name: "Paul reaches Rome", year: 60, epochId: "nt-era", importance: 1, passage: { book: "Acts", chapter: 28, verseStart: 16 }, description: "Paul lives in a rented house under guard for two years and receives everyone who comes.", locationId: "rome" },
  { id: "temple-destroyed-70", name: "The temple destroyed", year: 70, epochId: "nt-era", importance: 2, passage: { book: "Luke", chapter: 21, verseStart: 6 }, description: "Roman soldiers under Titus burn the second temple.", locationId: "jerusalem" },
  { id: "revelation", name: "Revelation", year: 95, epochId: "nt-era", importance: 2, passage: { book: "Revelation", chapter: 1 }, description: "John writes from exile on Patmos, on the usual dating in the reign of Domitian.", locationId: "patmos" },
];

export type Covenant = {
  id: string;
  name: string;
  year: number;
  parties: string;
  promise: string;
  sign: string;
  passage: { book: string; chapter: number };
  status: "active" | "fulfilled-expanded";
};

export const COVENANTS: Covenant[] = [
  { id: "noahic", name: "Covenant with Noah", year: -2348, parties: "God with Noah and every living creature", promise: "Never again a flood to destroy the earth.", sign: "The rainbow", passage: { book: "Genesis", chapter: 9 }, status: "active" },
  { id: "abrahamic", name: "Covenant with Abraham", year: -2091, parties: "God with Abraham and his descendants", promise: "Descendants, a land, and blessing for every nation.", sign: "Circumcision", passage: { book: "Genesis", chapter: 15 }, status: "fulfilled-expanded" },
  { id: "mosaic", name: "Covenant at Sinai", year: -1446, parties: "God with Israel, through Moses", promise: "Israel will be a kingdom of priests if it keeps the covenant.", sign: "The Sabbath", passage: { book: "Exodus", chapter: 19 }, status: "fulfilled-expanded" },
  { id: "davidic", name: "Covenant with David", year: -1003, parties: "God with David and his house", promise: "A throne that lasts forever.", sign: "None is named", passage: { book: "2 Samuel", chapter: 7 }, status: "fulfilled-expanded" },
  { id: "new", name: "The new covenant", year: 30, parties: "God with His people, through Christ", promise: "Sins forgiven and the law written on the heart.", sign: "The cup of the Lord's Supper", passage: { book: "Luke", chapter: 22 }, status: "active" },
];
