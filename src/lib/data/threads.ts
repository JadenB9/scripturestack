/**
 * Threads to follow over the wall of cross-references. Each step joins two
 * passages; threads.test.ts checks that the references are in the data and
 * that the texts exist.
 */

export type ThreadStep = { from: string; to: string; note: string };
export type Thread = { id: string; title: string; about: string; steps: ThreadStep[] };

export const THREADS: Thread[] = [
  {
    id: "lamb",
    title: "The lamb",
    about: "From Abraham’s answer to Isaac to the last chapters of Revelation.",
    steps: [
      {
        from: "Genesis 22:8",
        to: "John 1:29",
        note: "Isaac asks where the lamb is. John the Baptist points to Jesus.",
      },
      {
        from: "Exodus 12:5",
        to: "1 Peter 1:19",
        note: "The Passover lamb had to be without blemish. Peter uses the same words of Christ.",
      },
      {
        from: "Exodus 12:11",
        to: "1 Corinthians 5:7",
        note: "Israel eats the first Passover in Egypt. Paul calls Christ our Passover lamb.",
      },
      {
        from: "Isaiah 53:7",
        to: "Acts 8:32",
        note: "The Servant is led like a lamb to the slaughter. The Ethiopian is reading this verse when Philip meets him.",
      },
      {
        from: "John 1:29",
        to: "Revelation 5:6",
        note: "In the last book a Lamb that looks slain stands at the center of the throne.",
      },
      {
        from: "Revelation 7:17",
        to: "Revelation 21:4",
        note: "The Lamb becomes the shepherd, and God wipes away every tear.",
      },
    ],
  },
  {
    id: "shepherd",
    title: "The shepherd",
    about: "God as shepherd, the shepherds who failed, and the good one.",
    steps: [
      {
        from: "Genesis 49:24",
        to: "Psalms 80:1",
        note: "Jacob calls God the Shepherd of Israel, and so does the psalm.",
      },
      { from: "Psalms 23:1", to: "Isaiah 40:11", note: "One man’s shepherd, and a whole people’s." },
      {
        from: "Psalms 23:1",
        to: "John 10:11",
        note: "David says the LORD is his shepherd. Jesus says it of Himself.",
      },
      {
        from: "Ezekiel 34:23",
        to: "John 10:16",
        note: "One shepherd over the flock, promised to the exiles in Babylon.",
      },
      {
        from: "Zechariah 13:7",
        to: "Matthew 26:31",
        note: "Jesus quotes Zechariah on the way to the Mount of Olives, before the disciples scatter.",
      },
      {
        from: "John 10:11",
        to: "Hebrews 13:20",
        note: "The shepherd who gives his life is brought back from the dead.",
      },
      { from: "John 21:16", to: "1 Peter 5:2", note: "Peter is told to shepherd the sheep, and passes it on." },
      { from: "Psalms 23:2", to: "Revelation 7:17", note: "Quiet waters at one end, springs of living water at the other." },
    ],
  },
  {
    id: "psalm-22",
    title: "Psalm 22 at the cross",
    about: "The psalm the Gospels come back to when they tell of the crucifixion.",
    steps: [
      { from: "Psalms 22:1", to: "Matthew 27:46", note: "Jesus cries out the first line of the psalm." },
      { from: "Psalms 22:7", to: "Matthew 27:39", note: "People pass by and shake their heads." },
      { from: "Psalms 22:8", to: "Matthew 27:43", note: "The priests mock Him almost in the psalm’s own words." },
      { from: "Psalms 22:15", to: "John 19:28", note: "Thirst." },
      {
        from: "Psalms 22:16",
        to: "John 20:25",
        note: "Hands and feet. The standard Hebrew text reads “like a lion” here, and the old Greek translation “they dug.”",
      },
      { from: "Psalms 22:18", to: "John 19:24", note: "The soldiers cast lots for His clothes. John quotes the psalm." },
      {
        from: "Psalms 22:22",
        to: "Hebrews 2:12",
        note: "The psalm turns from pain to praise, and Hebrews puts that line in the mouth of Jesus.",
      },
    ],
  },
  {
    id: "isaiah-53",
    title: "Isaiah 53",
    about: "Six places where the New Testament quotes one chapter.",
    steps: [
      { from: "Isaiah 53:1", to: "John 12:38", note: "John quotes it to explain why many did not believe." },
      { from: "Isaiah 53:1", to: "Romans 10:16", note: "Paul quotes the same line about Israel and the gospel." },
      { from: "Isaiah 53:4", to: "Matthew 8:17", note: "Matthew quotes it about the healing of the sick." },
      { from: "Isaiah 53:5", to: "1 Peter 2:24", note: "By His stripes you are healed." },
      { from: "Isaiah 53:7-8", to: "Acts 8:32-33", note: "The passage the Ethiopian reads in his chariot." },
      { from: "Isaiah 53:12", to: "Luke 22:37", note: "Jesus quotes it at the Last Supper about Himself." },
    ],
  },
  {
    id: "creation",
    title: "Creation to new creation",
    about: "What the first chapters of the Bible begin, the last ones take up again.",
    steps: [
      { from: "Genesis 1:1", to: "John 1:1", note: "Two books that open with the same words: in the beginning." },
      { from: "Genesis 1:3", to: "2 Corinthians 4:6", note: "Paul on the God who said, let there be light." },
      { from: "Genesis 2:7", to: "1 Corinthians 15:45", note: "The first Adam and the last." },
      {
        from: "Isaiah 65:17",
        to: "2 Peter 3:13",
        note: "New heavens and a new earth, promised by Isaiah and still awaited by Peter.",
      },
      { from: "Isaiah 65:17", to: "Revelation 21:1", note: "John sees them." },
      { from: "Genesis 2:9", to: "Revelation 22:2", note: "The tree of life stands in the garden, and in the city." },
      {
        from: "Genesis 3:22",
        to: "Revelation 22:14",
        note: "The way to the tree is closed, and at the end it is opened again.",
      },
    ],
  },
  {
    id: "neighbor",
    title: "Love your neighbor",
    about: "Half a verse from Leviticus, quoted again and again in the New Testament.",
    steps: [
      { from: "Leviticus 19:18", to: "Matthew 5:43", note: "In the Sermon on the Mount, Jesus widens it to enemies." },
      { from: "Leviticus 19:18", to: "Mark 12:31", note: "The second of the two greatest commandments." },
      { from: "Leviticus 19:18", to: "Luke 10:27", note: "A lawyer quotes it, and hears about the good Samaritan." },
      { from: "Leviticus 19:18", to: "Romans 13:9", note: "Paul says it sums up the commandments." },
      { from: "Leviticus 19:18", to: "Galatians 5:14", note: "And again to the Galatians, in fewer words." },
      { from: "Leviticus 19:18", to: "James 2:8", note: "James calls it the royal law." },
    ],
  },
];
