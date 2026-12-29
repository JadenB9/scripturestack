/** Five witnesses to the text of the Bible, and seven places where they differ. */

export type Manuscript = {
  id: string;
  name: string;
  dateRange: string;
  description: string;
  locationToday: string;
  digitizationUrl: string;
  language: string;
  contains: string;
};

export const MANUSCRIPTS: Manuscript[] = [
  {
    id: "dss",
    name: "Dead Sea Scrolls",
    dateRange: "c. 250 BC to AD 68",
    description:
      "More than 900 scrolls, most of them in fragments, found in caves near Qumran from 1947 on. About a quarter are books of the Hebrew Bible. The Great Isaiah Scroll has all 66 chapters and is more than a thousand years older than the Leningrad Codex.",
    locationToday: "Mostly the Israel Museum and the Israel Antiquities Authority, Jerusalem",
    digitizationUrl: "https://www.deadseascrolls.org.il",
    language: "Hebrew, Aramaic and Greek",
    contains: "Parts of every book of the Hebrew Bible except Esther",
  },
  {
    id: "sinaiticus",
    name: "Codex Sinaiticus",
    dateRange: "c. AD 330 to 360",
    description:
      "A Greek Bible written by several scribes in the middle of the fourth century, and corrected by many hands after them. It is the oldest manuscript with the whole New Testament.",
    locationToday:
      "British Library, London, with leaves in Leipzig, at Saint Catherine's Monastery and in Saint Petersburg",
    digitizationUrl: "https://codexsinaiticus.org",
    language: "Greek",
    contains: "The whole New Testament and about half of the Old",
  },
  {
    id: "vaticanus",
    name: "Codex Vaticanus",
    dateRange: "Fourth century AD",
    description:
      "Probably a little older than Sinaiticus and often close to it. Modern editions of the Greek New Testament lean on the two of them more than on any other manuscripts. The original pages stop in the middle of Hebrews 9:14.",
    locationToday: "Vatican Library",
    digitizationUrl: "https://digi.vatlib.it/view/MSS_Vat.gr.1209",
    language: "Greek",
    contains:
      "Nearly all of the Old Testament, and the New as far as Hebrews 9:14, without Timothy, Titus, Philemon and Revelation",
  },
  {
    id: "masoretic",
    name: "Leningrad Codex",
    dateRange: "AD 1008 or 1009",
    description:
      "The oldest complete manuscript of the Hebrew Bible. It has the text of the Masoretes, the scribes who added vowel signs, accents and marginal counts to the consonants. Most printed Hebrew Bibles used by scholars follow it.",
    locationToday: "National Library of Russia, Saint Petersburg",
    digitizationUrl: "https://archive.org/details/Leningrad_Codex",
    language: "Hebrew and Aramaic",
    contains: "The whole Hebrew Bible",
  },
  {
    id: "textus-receptus",
    name: "Textus Receptus",
    dateRange: "Printed from 1516",
    description:
      "Not a manuscript but a line of printed Greek New Testaments, starting with the one Erasmus made in Basel from a handful of late copies. Tyndale and the King James translators worked from it. The name comes from the preface of the 1633 Elzevir edition.",
    locationToday: "In print. The link goes to the 1516 first edition in Basel University Library.",
    digitizationUrl: "https://doi.org/10.3931/e-rara-100603",
    language: "Greek",
    contains: "The whole New Testament",
  },
];

export type VariantSignificance = "minor" | "moderate" | "significant";

export type Reading = {
  label: string;
  text: string;
  /** Set when the text is a quotation; quotes.test.ts looks it up. */
  quotedFrom?: { translation: "BSB" | "KJV"; ref: string };
  witnesses: string[];
};

export type TextualVariant = {
  id: string;
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  passage: string;
  significance: VariantSignificance;
  readings: Reading[];
  note: string;
};

export const VARIANTS: TextualVariant[] = [
  {
    id: "mark-16-long-ending",
    book: "Mark",
    chapter: 16,
    verseStart: 9,
    verseEnd: 20,
    passage: "Mark 16:9–20",
    significance: "significant",
    readings: [
      {
        label: "With the long ending",
        text: "Twelve verses follow: Jesus appears to Mary Magdalene and to the disciples, sends them out, and is taken up into heaven.",
        witnesses: ["Codex Alexandrinus", "Codex Bezae", "Most later manuscripts", "Textus Receptus"],
      },
      {
        label: "Without it",
        text: "The Gospel stops at 16:8 with the women running from the tomb, afraid.",
        witnesses: ["Codex Sinaiticus", "Codex Vaticanus", "Sinaitic Syriac"],
      },
    ],
    note: "The two oldest manuscripts end at 16:8. The long ending was already known in the second century. A few manuscripts have a different, shorter ending, some of them alongside the long one. Most translations print the verses with a note.",
  },
  {
    id: "john-pericope-adulterae",
    book: "John",
    chapter: 7,
    verseStart: 53,
    passage: "John 7:53–8:11",
    significance: "significant",
    readings: [
      {
        label: "With the story",
        text: "Let him who is without sin among you be the first to cast a stone at her.",
        quotedFrom: { translation: "BSB", ref: "John 8:7" },
        witnesses: ["Codex Bezae", "Latin Vulgate", "Most later manuscripts", "Textus Receptus"],
      },
      {
        label: "Without it",
        text: "John 7:52 goes straight on to 8:12.",
        witnesses: ["Papyrus 66", "Papyrus 75", "Codex Sinaiticus", "Codex Vaticanus"],
      },
    ],
    note: "The woman caught in adultery is missing from the earliest Greek manuscripts. In some later ones it stands elsewhere, after Luke 21:38 or at the end of John. Many scholars think the story is old but was not at first part of John's Gospel.",
  },
  {
    id: "1john-5-7-comma",
    book: "1 John",
    chapter: 5,
    verseStart: 7,
    verseEnd: 8,
    passage: "1 John 5:7–8",
    significance: "significant",
    readings: [
      {
        label: "With the heavenly witnesses",
        text: "For there are three that bear record in heaven, the Father, the Word, and the Holy Ghost: and these three are one.",
        quotedFrom: { translation: "KJV", ref: "1 John 5:7" },
        witnesses: ["Later Latin manuscripts", "A few late Greek manuscripts", "Textus Receptus from 1522"],
      },
      {
        label: "Without them",
        text: "For there are three that testify: the Spirit, the water, and the blood—and these three are in agreement.",
        quotedFrom: { translation: "BSB", ref: "1 John 5:7-8" },
        witnesses: ["Codex Sinaiticus", "Codex Vaticanus", "Codex Alexandrinus", "Nearly all Greek manuscripts"],
      },
    ],
    note: "The longer text grew up in Latin. Erasmus left it out of his first two editions and put it into the third, in 1522, after he was shown a Greek copy that had it. From there it reached the King James Version.",
  },
  {
    id: "matt-6-13-doxology",
    book: "Matthew",
    chapter: 6,
    verseStart: 13,
    passage: "Matthew 6:13",
    significance: "moderate",
    readings: [
      {
        label: "With the closing words",
        text: "For thine is the kingdom, and the power, and the glory, for ever. Amen.",
        quotedFrom: { translation: "KJV", ref: "Matthew 6:13" },
        witnesses: ["Most later manuscripts", "Textus Receptus"],
      },
      {
        label: "Without them",
        text: "And lead us not into temptation, but deliver us from the evil one.",
        quotedFrom: { translation: "BSB", ref: "Matthew 6:13" },
        witnesses: ["Codex Sinaiticus", "Codex Vaticanus", "Codex Bezae", "Most Old Latin manuscripts"],
      },
    ],
    note: "The end of the Lord's Prayer as many people say it was probably added from worship. The Didache, a church manual from around AD 100, already closes the prayer with a similar line.",
  },
  {
    id: "rom-8-1",
    book: "Romans",
    chapter: 8,
    verseStart: 1,
    passage: "Romans 8:1",
    significance: "minor",
    readings: [
      {
        label: "Short",
        text: "Therefore, there is now no condemnation for those who are in Christ Jesus.",
        quotedFrom: { translation: "BSB", ref: "Romans 8:1" },
        witnesses: ["Codex Sinaiticus as first written", "Codex Vaticanus"],
      },
      {
        label: "Long",
        text: "There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.",
        quotedFrom: { translation: "KJV", ref: "Romans 8:1" },
        witnesses: ["Most later manuscripts", "Textus Receptus"],
      },
    ],
    note: "The extra words match the end of verse 4. A copyist's eye or memory probably carried them up. A few manuscripts, Codex Alexandrinus among them, have only the first half.",
  },
  {
    id: "acts-8-37",
    book: "Acts",
    chapter: 8,
    verseStart: 37,
    passage: "Acts 8:37",
    significance: "moderate",
    readings: [
      {
        label: "With the verse",
        text: "And Philip said, If thou believest with all thine heart, thou mayest. And he answered and said, I believe that Jesus Christ is the Son of God.",
        quotedFrom: { translation: "KJV", ref: "Acts 8:37" },
        witnesses: ["Codex Laudianus", "Some Old Latin manuscripts", "Textus Receptus"],
      },
      {
        label: "Without it",
        text: "The Ethiopian asks what stands in the way of his baptism, and Philip baptizes him.",
        witnesses: ["Papyrus 45", "Papyrus 74", "Codex Sinaiticus", "Codex Vaticanus"],
      },
    ],
    note: "Irenaeus knew the verse around AD 180, but nearly all early manuscripts leave it out, and so does the BSB. That is why its text goes from verse 36 to verse 38.",
  },
  {
    id: "luke-22-43-44",
    book: "Luke",
    chapter: 22,
    verseStart: 43,
    verseEnd: 44,
    passage: "Luke 22:43–44",
    significance: "moderate",
    readings: [
      {
        label: "With the verses",
        text: "Then an angel from heaven appeared to Him and strengthened Him.",
        quotedFrom: { translation: "BSB", ref: "Luke 22:43" },
        witnesses: [
          "Codex Sinaiticus as first written",
          "Codex Bezae",
          "Most later manuscripts",
          "Justin Martyr and Irenaeus",
        ],
      },
      {
        label: "Without them",
        text: "Jesus prays in verse 42 and gets up in verse 45.",
        witnesses: ["Papyrus 75", "Codex Vaticanus", "Codex Alexandrinus"],
      },
    ],
    note: "The angel, and the sweat like drops of blood, were known in the second century and are missing from some of the best manuscripts. Scholars are divided.",
  },
];
