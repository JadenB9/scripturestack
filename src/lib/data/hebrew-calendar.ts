/**
 * The months of the Hebrew calendar with their feasts and fasts. `starts` is
 * the day of the month a feast begins on; the calendar page works out the next
 * date from it.
 */

export type HebrewMonth = {
  index: number;
  name: string;
  hebrewName: string;
  gregorian: string;
  feasts: Feast[];
};

export type FeastType = "pilgrimage" | "feast" | "fast" | "new-moon" | "sabbath";

export type Feast = {
  id: string;
  name: string;
  hebrewName: string;
  type: FeastType;
  dayRange: string;
  starts?: number;
  leviticalReference: string;
  significance: string;
  /** A verse of the New Testament that takes the feast up. */
  fulfillment?: { quote: string; ref: string };
  passages: Array<{ book: string; chapter: number; verseStart?: number; verseEnd?: number }>;
};

export const HEBREW_MONTHS: HebrewMonth[] = [
  {
    index: 1,
    name: "Nisan (Abib)",
    hebrewName: "נִיסָן",
    gregorian: "Mar–Apr",
    feasts: [
      {
        id: "passover",
        name: "Passover",
        hebrewName: "פֶּסַח",
        type: "pilgrimage",
        dayRange: "14 Nisan",
        starts: 14,
        leviticalReference: "Leviticus 23:5",
        significance:
          "Remembers the night the LORD passed over the houses of Israel in Egypt. A lamb was killed at twilight and eaten that night.",
        fulfillment: { quote: "For Christ, our Passover lamb, has been sacrificed.", ref: "1 Corinthians 5:7" },
        passages: [
          { book: "Exodus", chapter: 12 },
          { book: "Leviticus", chapter: 23, verseStart: 5 },
          { book: "Luke", chapter: 22, verseStart: 7 },
        ],
      },
      {
        id: "unleavened",
        name: "Unleavened Bread",
        hebrewName: "חַג הַמַּצּוֹת",
        type: "pilgrimage",
        dayRange: "15–21 Nisan",
        starts: 15,
        leviticalReference: "Leviticus 23:6–8",
        significance: "Seven days without yeast, because Israel left Egypt too fast for the bread to rise.",
        fulfillment: {
          quote:
            "Therefore let us keep the feast, not with the old bread, leavened with malice and wickedness, but with the unleavened bread of sincerity and of truth.",
          ref: "1 Corinthians 5:8",
        },
        passages: [{ book: "Leviticus", chapter: 23, verseStart: 6, verseEnd: 8 }],
      },
      {
        id: "firstfruits",
        name: "Firstfruits",
        hebrewName: "בִּכּוּרִים",
        type: "feast",
        dayRange: "16 Nisan, or the Sunday of Passover week",
        starts: 16,
        leviticalReference: "Leviticus 23:9–14",
        significance:
          "The first sheaf of the barley harvest is waved before the LORD. Nobody eats the new grain before that. Leviticus sets it on the day after the Sabbath. The rabbis took that Sabbath for the first day of the feast, which gives 16 Nisan. The Sadducees took it for the Saturday.",
        fulfillment: {
          quote: "But Christ has indeed been raised from the dead, the firstfruits of those who have fallen asleep.",
          ref: "1 Corinthians 15:20",
        },
        passages: [{ book: "Leviticus", chapter: 23, verseStart: 9, verseEnd: 14 }],
      },
    ],
  },
  {
    index: 2,
    name: "Iyar (Ziv)",
    hebrewName: "אִיָּר",
    gregorian: "Apr–May",
    feasts: [
      {
        id: "second-passover",
        name: "Second Passover",
        hebrewName: "פֶּסַח שֵׁנִי",
        type: "feast",
        dayRange: "14 Iyar",
        starts: 14,
        leviticalReference: "Numbers 9:10–11",
        significance: "A month later, for anyone who was unclean or on a journey the first time.",
        passages: [{ book: "Numbers", chapter: 9, verseStart: 10, verseEnd: 11 }],
      },
    ],
  },
  {
    index: 3,
    name: "Sivan",
    hebrewName: "סִיוָן",
    gregorian: "May–Jun",
    feasts: [
      {
        id: "shavuot",
        name: "Weeks (Pentecost)",
        hebrewName: "שָׁבוּעוֹת",
        type: "pilgrimage",
        dayRange: "6 Sivan, the fiftieth day from Firstfruits",
        starts: 6,
        leviticalReference: "Leviticus 23:15–22",
        significance: "The wheat harvest. Later tradition also remembers the giving of the Law at Sinai on this day.",
        fulfillment: {
          quote:
            "And they were all filled with the Holy Spirit and began to speak in other tongues as the Spirit enabled them.",
          ref: "Acts 2:4",
        },
        passages: [
          { book: "Leviticus", chapter: 23, verseStart: 15, verseEnd: 22 },
          { book: "Acts", chapter: 2 },
        ],
      },
    ],
  },
  {
    index: 4,
    name: "Tammuz",
    hebrewName: "תַּמּוּז",
    gregorian: "Jun–Jul",
    feasts: [
      {
        id: "fast-17-tammuz",
        name: "Fast of the Fourth Month",
        hebrewName: "שִׁבְעָה עָשָׂר בְּתַמּוּז",
        type: "fast",
        dayRange: "17 Tammuz",
        starts: 17,
        leviticalReference: "Zechariah 8:19",
        significance:
          "Mourns the breach of Jerusalem's walls. Jeremiah puts the Babylonian breach on the ninth of the month; the fast is kept on the seventeenth, the traditional date of the Roman one.",
        passages: [
          { book: "Zechariah", chapter: 8, verseStart: 19 },
          { book: "Jeremiah", chapter: 52, verseStart: 6 },
        ],
      },
    ],
  },
  {
    index: 5,
    name: "Av",
    hebrewName: "אָב",
    gregorian: "Jul–Aug",
    feasts: [
      {
        id: "tisha-bav",
        name: "Ninth of Av",
        hebrewName: "תִּשְׁעָה בְּאָב",
        type: "fast",
        dayRange: "9 Av",
        starts: 9,
        leviticalReference: "Zechariah 8:19",
        significance: "Mourns both temples, which by tradition were destroyed on this date. Lamentations is read.",
        passages: [
          { book: "Jeremiah", chapter: 52, verseStart: 12 },
          { book: "Zechariah", chapter: 7, verseStart: 3 },
        ],
      },
    ],
  },
  { index: 6, name: "Elul", hebrewName: "אֱלוּל", gregorian: "Aug–Sep", feasts: [] },
  {
    index: 7,
    name: "Tishri (Ethanim)",
    hebrewName: "תִּשְׁרֵי",
    gregorian: "Sep–Oct",
    feasts: [
      {
        id: "trumpets",
        name: "Trumpets (Rosh Hashanah)",
        hebrewName: "יוֹם תְּרוּעָה",
        type: "feast",
        dayRange: "1 Tishri",
        starts: 1,
        leviticalReference: "Leviticus 23:23–25",
        significance: "A day of rest announced with trumpet blasts. It later became the Jewish New Year.",
        passages: [
          { book: "Leviticus", chapter: 23, verseStart: 23, verseEnd: 25 },
          { book: "Numbers", chapter: 29, verseStart: 1, verseEnd: 6 },
        ],
      },
      {
        id: "fast-gedaliah",
        name: "Fast of the Seventh Month",
        hebrewName: "צוֹם גְּדַלְיָּה",
        type: "fast",
        dayRange: "3 Tishri",
        starts: 3,
        leviticalReference: "Zechariah 8:19",
        significance: "Mourns Gedaliah, the governor murdered soon after Jerusalem fell.",
        passages: [
          { book: "2 Kings", chapter: 25, verseStart: 25 },
          { book: "Jeremiah", chapter: 41, verseStart: 1 },
        ],
      },
      {
        id: "day-of-atonement",
        name: "Day of Atonement",
        hebrewName: "יוֹם כִּפּוּר",
        type: "fast",
        dayRange: "10 Tishri",
        starts: 10,
        leviticalReference: "Leviticus 16; 23:26–32",
        significance:
          "The one day of the year when the high priest went into the Most Holy Place, with blood for his own sins and the people's.",
        fulfillment: {
          quote:
            "He did not enter by the blood of goats and calves, but He entered the Most Holy Place once for all by His own blood, thus securing eternal redemption.",
          ref: "Hebrews 9:12",
        },
        passages: [
          { book: "Leviticus", chapter: 16 },
          { book: "Hebrews", chapter: 9, verseStart: 11, verseEnd: 14 },
        ],
      },
      {
        id: "tabernacles",
        name: "Tabernacles (Booths)",
        hebrewName: "סֻכּוֹת",
        type: "pilgrimage",
        dayRange: "15–21 Tishri, with a closing day on the 22nd",
        starts: 15,
        leviticalReference: "Leviticus 23:33–43",
        significance:
          "A week in shelters made of branches, to remember the years in the wilderness, at the end of the harvest.",
        fulfillment: { quote: "The Word became flesh and made His dwelling among us.", ref: "John 1:14" },
        passages: [
          { book: "Leviticus", chapter: 23, verseStart: 33, verseEnd: 43 },
          { book: "John", chapter: 7 },
        ],
      },
    ],
  },
  { index: 8, name: "Marcheshvan (Bul)", hebrewName: "חֶשְׁוָן", gregorian: "Oct–Nov", feasts: [] },
  {
    index: 9,
    name: "Kislev",
    hebrewName: "כִּסְלֵו",
    gregorian: "Nov–Dec",
    feasts: [
      {
        id: "hanukkah",
        name: "Dedication (Hanukkah)",
        hebrewName: "חֲנֻכָּה",
        type: "feast",
        dayRange: "Eight days from 25 Kislev",
        starts: 25,
        leviticalReference: "1 Maccabees 4:36–59",
        significance:
          "Remembers the cleansing of the temple in 164 BC, after Antiochus IV had defiled it. It is later than the Hebrew Bible, but John mentions it.",
        fulfillment: {
          quote: "At that time the Feast of Dedication took place in Jerusalem. It was winter,",
          ref: "John 10:22",
        },
        passages: [{ book: "John", chapter: 10, verseStart: 22 }],
      },
    ],
  },
  {
    index: 10,
    name: "Tevet",
    hebrewName: "טֵבֵת",
    gregorian: "Dec–Jan",
    feasts: [
      {
        id: "fast-tevet",
        name: "Fast of the Tenth Month",
        hebrewName: "עֲשָׂרָה בְּטֵבֵת",
        type: "fast",
        dayRange: "10 Tevet",
        starts: 10,
        leviticalReference: "Zechariah 8:19",
        significance: "Mourns the day Nebuchadnezzar began the siege of Jerusalem, usually dated to January 588 BC.",
        passages: [{ book: "2 Kings", chapter: 25, verseStart: 1 }],
      },
    ],
  },
  { index: 11, name: "Shevat", hebrewName: "שְׁבָט", gregorian: "Jan–Feb", feasts: [] },
  {
    index: 12,
    name: "Adar",
    hebrewName: "אֲדָר",
    gregorian: "Feb–Mar",
    feasts: [
      {
        id: "purim",
        name: "Purim",
        hebrewName: "פּוּרִים",
        type: "feast",
        dayRange: "14 Adar, and 15 Adar in walled cities",
        starts: 14,
        leviticalReference: "Esther 9:20–32",
        significance:
          "Celebrates how Esther and Mordecai stopped Haman's plan to kill the Jews of Persia. In leap years it falls in the second Adar.",
        passages: [{ book: "Esther", chapter: 9, verseStart: 20, verseEnd: 32 }],
      },
    ],
  },
];
