/**
 * The 66 books in the order of a Protestant Bible. Authors and dates are the
 * traditional ones; many are debated. Verse counts are those of the KJV.
 */

export type Testament = "OT" | "NT";
export type Genre =
  | "Law"
  | "History"
  | "Poetry"
  | "Wisdom"
  | "Prophecy"
  | "Gospel"
  | "Epistle"
  | "Apocalyptic";

export interface BookMeta {
  name: string;
  abbr: string;
  testament: Testament;
  genre: Genre;
  chapters: number;
  verses: number;
  author: string;
  dateWritten: string;
  theme: string;
}

export const BOOKS: BookMeta[] = [
  { name: "Genesis", abbr: "Gen", testament: "OT", genre: "Law", chapters: 50, verses: 1533, author: "Moses", dateWritten: "c. 1440–1400 BC", theme: "Creation, the flood, and the family of Abraham from Canaan to Egypt." },
  { name: "Exodus", abbr: "Exo", testament: "OT", genre: "Law", chapters: 40, verses: 1213, author: "Moses", dateWritten: "c. 1440–1400 BC", theme: "Israel leaves Egypt, receives the Law at Sinai and builds the tabernacle." },
  { name: "Leviticus", abbr: "Lev", testament: "OT", genre: "Law", chapters: 27, verses: 859, author: "Moses", dateWritten: "c. 1440 BC", theme: "Offerings, priests, clean and unclean, and the feasts." },
  { name: "Numbers", abbr: "Num", testament: "OT", genre: "Law", chapters: 36, verses: 1288, author: "Moses", dateWritten: "c. 1440–1400 BC", theme: "Two censuses and forty years in the wilderness between Sinai and the Jordan." },
  { name: "Deuteronomy", abbr: "Deut", testament: "OT", genre: "Law", chapters: 34, verses: 959, author: "Moses", dateWritten: "c. 1406 BC", theme: "Moses' last speeches to Israel before it crosses into the land." },
  { name: "Joshua", abbr: "Josh", testament: "OT", genre: "History", chapters: 24, verses: 658, author: "Joshua and later editors", dateWritten: "c. 1400 BC", theme: "Israel takes the land and divides it among the tribes." },
  { name: "Judges", abbr: "Jdg", testament: "OT", genre: "History", chapters: 21, verses: 618, author: "Samuel (tradition)", dateWritten: "c. 1050 BC", theme: "Israel falls away and is rescued, over and over, in the years before it has a king." },
  { name: "Ruth", abbr: "Rth", testament: "OT", genre: "History", chapters: 4, verses: 85, author: "Unknown", dateWritten: "c. 1000 BC", theme: "A widow from Moab follows her mother-in-law to Bethlehem." },
  { name: "1 Samuel", abbr: "1Sa", testament: "OT", genre: "History", chapters: 31, verses: 810, author: "Samuel and others", dateWritten: "c. 930 BC", theme: "Samuel, Saul, and David before he is king." },
  { name: "2 Samuel", abbr: "2Sa", testament: "OT", genre: "History", chapters: 24, verses: 695, author: "Unknown", dateWritten: "c. 930 BC", theme: "David's forty years as king." },
  { name: "1 Kings", abbr: "1Ki", testament: "OT", genre: "History", chapters: 22, verses: 816, author: "Unknown", dateWritten: "c. 560 BC", theme: "Solomon and the temple, the split kingdom, and Elijah." },
  { name: "2 Kings", abbr: "2Ki", testament: "OT", genre: "History", chapters: 25, verses: 719, author: "Unknown", dateWritten: "c. 560 BC", theme: "Elisha, the last kings of Israel and Judah, and the exile." },
  { name: "1 Chronicles", abbr: "1Ch", testament: "OT", genre: "History", chapters: 29, verses: 942, author: "Ezra (tradition)", dateWritten: "c. 450 BC", theme: "Family lists from Adam onward, then David's reign told again." },
  { name: "2 Chronicles", abbr: "2Ch", testament: "OT", genre: "History", chapters: 36, verses: 822, author: "Ezra (tradition)", dateWritten: "c. 450 BC", theme: "Solomon and the kings of Judah, with the temple at the center." },
  { name: "Ezra", abbr: "Ezr", testament: "OT", genre: "History", chapters: 10, verses: 280, author: "Ezra", dateWritten: "c. 450 BC", theme: "The first exiles come home and rebuild the temple." },
  { name: "Nehemiah", abbr: "Neh", testament: "OT", genre: "History", chapters: 13, verses: 406, author: "Nehemiah", dateWritten: "c. 430 BC", theme: "The walls of Jerusalem go up, and the Law is read aloud." },
  { name: "Esther", abbr: "Est", testament: "OT", genre: "History", chapters: 10, verses: 167, author: "Unknown", dateWritten: "c. 460 BC", theme: "A Jewish queen of Persia saves her people. God is never named." },
  { name: "Job", abbr: "Job", testament: "OT", genre: "Wisdom", chapters: 42, verses: 1070, author: "Unknown", dateWritten: "Unknown", theme: "A good man loses everything and argues with his friends, and with God, about why." },
  { name: "Psalms", abbr: "Psa", testament: "OT", genre: "Poetry", chapters: 150, verses: 2461, author: "David and others", dateWritten: "c. 1440–430 BC", theme: "One hundred and fifty prayers and songs." },
  { name: "Proverbs", abbr: "Pro", testament: "OT", genre: "Wisdom", chapters: 31, verses: 915, author: "Solomon and others", dateWritten: "c. 950–700 BC", theme: "Short sayings about living wisely." },
  { name: "Ecclesiastes", abbr: "Ecc", testament: "OT", genre: "Wisdom", chapters: 12, verses: 222, author: "Solomon (tradition)", dateWritten: "c. 935 BC", theme: "The Teacher asks what is worth doing under the sun." },
  { name: "Song of Solomon", abbr: "Sng", testament: "OT", genre: "Poetry", chapters: 8, verses: 117, author: "Solomon (tradition)", dateWritten: "c. 965 BC", theme: "Love poems between a bride and her beloved." },
  { name: "Isaiah", abbr: "Isa", testament: "OT", genre: "Prophecy", chapters: 66, verses: 1292, author: "Isaiah", dateWritten: "c. 740–680 BC", theme: "Judgment and comfort for Judah, and the songs of the Servant." },
  { name: "Jeremiah", abbr: "Jer", testament: "OT", genre: "Prophecy", chapters: 52, verses: 1364, author: "Jeremiah", dateWritten: "c. 627–580 BC", theme: "Forty years of warnings before Jerusalem falls, and the promise of a new covenant." },
  { name: "Lamentations", abbr: "Lam", testament: "OT", genre: "Poetry", chapters: 5, verses: 154, author: "Jeremiah (tradition)", dateWritten: "c. 586 BC", theme: "Five poems over the ruins of Jerusalem." },
  { name: "Ezekiel", abbr: "Ezk", testament: "OT", genre: "Prophecy", chapters: 48, verses: 1273, author: "Ezekiel", dateWritten: "c. 593–571 BC", theme: "Visions among the exiles in Babylon, ending with a new temple." },
  { name: "Daniel", abbr: "Dan", testament: "OT", genre: "Apocalyptic", chapters: 12, verses: 357, author: "Daniel", dateWritten: "c. 605–530 BC", theme: "Daniel and his friends at foreign courts, and visions of kingdoms to come." },
  { name: "Hosea", abbr: "Hos", testament: "OT", genre: "Prophecy", chapters: 14, verses: 197, author: "Hosea", dateWritten: "c. 750–715 BC", theme: "A prophet's broken marriage stands for God and Israel." },
  { name: "Joel", abbr: "Jol", testament: "OT", genre: "Prophecy", chapters: 3, verses: 73, author: "Joel", dateWritten: "Uncertain", theme: "A plague of locusts and the day of the LORD." },
  { name: "Amos", abbr: "Amo", testament: "OT", genre: "Prophecy", chapters: 9, verses: 146, author: "Amos", dateWritten: "c. 760 BC", theme: "A shepherd from Judah speaks against injustice in the north." },
  { name: "Obadiah", abbr: "Oba", testament: "OT", genre: "Prophecy", chapters: 1, verses: 21, author: "Obadiah", dateWritten: "c. 586 BC", theme: "One chapter against Edom." },
  { name: "Jonah", abbr: "Jon", testament: "OT", genre: "Prophecy", chapters: 4, verses: 48, author: "Jonah", dateWritten: "c. 780 BC", theme: "A prophet runs from his errand to Nineveh." },
  { name: "Micah", abbr: "Mic", testament: "OT", genre: "Prophecy", chapters: 7, verses: 105, author: "Micah", dateWritten: "c. 735–700 BC", theme: "Judgment on both capitals, and a ruler from Bethlehem." },
  { name: "Nahum", abbr: "Nah", testament: "OT", genre: "Prophecy", chapters: 3, verses: 47, author: "Nahum", dateWritten: "c. 650 BC", theme: "The fall of Nineveh." },
  { name: "Habakkuk", abbr: "Hab", testament: "OT", genre: "Prophecy", chapters: 3, verses: 56, author: "Habakkuk", dateWritten: "c. 605 BC", theme: "A prophet asks God why evil goes unpunished, and gets an answer." },
  { name: "Zephaniah", abbr: "Zep", testament: "OT", genre: "Prophecy", chapters: 3, verses: 53, author: "Zephaniah", dateWritten: "c. 625 BC", theme: "The day of the LORD, and a remnant that sings." },
  { name: "Haggai", abbr: "Hag", testament: "OT", genre: "Prophecy", chapters: 2, verses: 38, author: "Haggai", dateWritten: "c. 520 BC", theme: "Four short messages to get the temple finished." },
  { name: "Zechariah", abbr: "Zec", testament: "OT", genre: "Prophecy", chapters: 14, verses: 211, author: "Zechariah", dateWritten: "c. 520–480 BC", theme: "Night visions, and a king on a donkey." },
  { name: "Malachi", abbr: "Mal", testament: "OT", genre: "Prophecy", chapters: 4, verses: 55, author: "Malachi", dateWritten: "c. 430 BC", theme: "Six disputes between God and a tired people." },
  { name: "Matthew", abbr: "Mat", testament: "NT", genre: "Gospel", chapters: 28, verses: 1071, author: "Matthew (Levi)", dateWritten: "c. AD 60", theme: "The life of Jesus with five long blocks of teaching, written with an eye on the Hebrew Scriptures." },
  { name: "Mark", abbr: "Mrk", testament: "NT", genre: "Gospel", chapters: 16, verses: 678, author: "John Mark", dateWritten: "c. AD 55–65", theme: "The shortest Gospel, and the fastest." },
  { name: "Luke", abbr: "Luk", testament: "NT", genre: "Gospel", chapters: 24, verses: 1151, author: "Luke the physician", dateWritten: "c. AD 60–62", theme: "The life of Jesus, gathered from eyewitnesses for Theophilus." },
  { name: "John", abbr: "Jhn", testament: "NT", genre: "Gospel", chapters: 21, verses: 879, author: "John the apostle", dateWritten: "c. AD 85–95", theme: "Seven signs, long conversations, and the last evening with the disciples." },
  { name: "Acts", abbr: "Act", testament: "NT", genre: "History", chapters: 28, verses: 1007, author: "Luke", dateWritten: "c. AD 62", theme: "Luke's second volume: from Jerusalem to Rome in about thirty years." },
  { name: "Romans", abbr: "Rom", testament: "NT", genre: "Epistle", chapters: 16, verses: 433, author: "Paul", dateWritten: "c. AD 57", theme: "Paul's longest letter: how God puts people right with Himself." },
  { name: "1 Corinthians", abbr: "1Co", testament: "NT", genre: "Epistle", chapters: 16, verses: 437, author: "Paul", dateWritten: "c. AD 55", theme: "Answers to a divided church: lawsuits, marriage, worship, resurrection." },
  { name: "2 Corinthians", abbr: "2Co", testament: "NT", genre: "Epistle", chapters: 13, verses: 257, author: "Paul", dateWritten: "c. AD 56", theme: "Paul defends his work and writes about strength in weakness." },
  { name: "Galatians", abbr: "Gal", testament: "NT", genre: "Epistle", chapters: 6, verses: 149, author: "Paul", dateWritten: "c. AD 49", theme: "Gentile believers don't have to be circumcised." },
  { name: "Ephesians", abbr: "Eph", testament: "NT", genre: "Epistle", chapters: 6, verses: 155, author: "Paul", dateWritten: "c. AD 60", theme: "One church out of Jews and Gentiles, and how it should live." },
  { name: "Philippians", abbr: "Php", testament: "NT", genre: "Epistle", chapters: 4, verses: 104, author: "Paul", dateWritten: "c. AD 61", theme: "A thank-you letter from prison, full of joy." },
  { name: "Colossians", abbr: "Col", testament: "NT", genre: "Epistle", chapters: 4, verses: 95, author: "Paul", dateWritten: "c. AD 60", theme: "Christ above every power, and what follows from it." },
  { name: "1 Thessalonians", abbr: "1Th", testament: "NT", genre: "Epistle", chapters: 5, verses: 89, author: "Paul", dateWritten: "c. AD 51", theme: "Encouragement for a young church waiting for the Lord's return." },
  { name: "2 Thessalonians", abbr: "2Th", testament: "NT", genre: "Epistle", chapters: 3, verses: 47, author: "Paul", dateWritten: "c. AD 51", theme: "The day of the Lord hasn't come yet, so keep working." },
  { name: "1 Timothy", abbr: "1Ti", testament: "NT", genre: "Epistle", chapters: 6, verses: 113, author: "Paul", dateWritten: "c. AD 63", theme: "How a church should be led and cared for." },
  { name: "2 Timothy", abbr: "2Ti", testament: "NT", genre: "Epistle", chapters: 4, verses: 83, author: "Paul", dateWritten: "c. AD 67", theme: "Paul's last letter." },
  { name: "Titus", abbr: "Tit", testament: "NT", genre: "Epistle", chapters: 3, verses: 46, author: "Paul", dateWritten: "c. AD 63", theme: "Setting up churches on Crete." },
  { name: "Philemon", abbr: "Phm", testament: "NT", genre: "Epistle", chapters: 1, verses: 25, author: "Paul", dateWritten: "c. AD 60", theme: "Paul asks a friend to take back a runaway slave as a brother." },
  { name: "Hebrews", abbr: "Heb", testament: "NT", genre: "Epistle", chapters: 13, verses: 303, author: "Unknown", dateWritten: "c. AD 65", theme: "A sermon on why Christ is greater than the priests and offerings before Him." },
  { name: "James", abbr: "Jas", testament: "NT", genre: "Epistle", chapters: 5, verses: 108, author: "James, brother of Jesus", dateWritten: "c. AD 45", theme: "Practical advice: watch your tongue, look after the poor, act on what you believe." },
  { name: "1 Peter", abbr: "1Pe", testament: "NT", genre: "Epistle", chapters: 5, verses: 105, author: "Peter", dateWritten: "c. AD 63", theme: "Hope for scattered churches under pressure." },
  { name: "2 Peter", abbr: "2Pe", testament: "NT", genre: "Epistle", chapters: 3, verses: 61, author: "Peter", dateWritten: "c. AD 66", theme: "A warning about false teachers and a reminder that the Lord is not slow." },
  { name: "1 John", abbr: "1Jn", testament: "NT", genre: "Epistle", chapters: 5, verses: 105, author: "John the apostle", dateWritten: "c. AD 90", theme: "God is light, and God is love." },
  { name: "2 John", abbr: "2Jn", testament: "NT", genre: "Epistle", chapters: 1, verses: 13, author: "John the apostle", dateWritten: "c. AD 90", theme: "A note about truth, love and deceivers." },
  { name: "3 John", abbr: "3Jn", testament: "NT", genre: "Epistle", chapters: 1, verses: 14, author: "John the apostle", dateWritten: "c. AD 90", theme: "A note about hospitality." },
  { name: "Jude", abbr: "Jud", testament: "NT", genre: "Epistle", chapters: 1, verses: 25, author: "Jude, brother of James", dateWritten: "c. AD 65", theme: "A short, sharp warning about people who have slipped in." },
  { name: "Revelation", abbr: "Rev", testament: "NT", genre: "Apocalyptic", chapters: 22, verses: 404, author: "John the apostle", dateWritten: "c. AD 95", theme: "Letters to seven churches, and visions of the end." },
];

export const BOOKS_BY_NAME = new Map(BOOKS.map((b) => [b.name, b]));

export function getBook(name: string): BookMeta | undefined {
  return BOOKS_BY_NAME.get(decodeURIComponent(name));
}

export function getBookIndex(name: string): number {
  return BOOKS.findIndex((b) => b.name === decodeURIComponent(name));
}

/** One colour per kind of book. The values are in globals.css. */
export const GENRE_COLORS: Record<Genre, string> = {
  Law: "var(--g-law)",
  History: "var(--g-history)",
  Poetry: "var(--g-poetry)",
  Wisdom: "var(--g-wisdom)",
  Prophecy: "var(--g-prophecy)",
  Gospel: "var(--g-gospel)",
  Epistle: "var(--g-epistle)",
  Apocalyptic: "var(--g-apocalyptic)",
};
