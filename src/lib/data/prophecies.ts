/**
 * Prophecies and the passages the New Testament or Christian tradition connects
 * with them. The status is the usual Christian reading, not a neutral verdict.
 * Texts are BSB wording; quotes.test.ts checks them.
 */

export type ProphecyStatus = "fulfilled" | "partial" | "future";
export type ProphecyCategory = "Messianic" | "Israel" | "Gentiles" | "Judgment" | "Restoration" | "End Times";

export type Prophecy = {
  id: string;
  title: string;
  otReference: { book: string; chapter: number; verseStart?: number; verseEnd?: number };
  otText: string;
  ntFulfillment?: { book: string; chapter: number; verseStart?: number; verseEnd?: number };
  ntText?: string;
  status: ProphecyStatus;
  category: ProphecyCategory;
  notes: string;
};

export const PROPHECIES: Prophecy[] = [
  {
    id: "seed-of-woman",
    title: "The woman's offspring will crush the serpent's head",
    otReference: { book: "Genesis", chapter: 3, verseStart: 15 },
    otText:
      "And I will put enmity between you and the woman, and between your seed and her seed. He will crush your head, and you will strike his heel.",
    ntFulfillment: { book: "Romans", chapter: 16, verseStart: 20 },
    ntText: "The God of peace will soon crush Satan under your feet. The grace of our Lord Jesus Christ be with you.",
    status: "partial",
    category: "Messianic",
    notes: "Christians have long read this as the first promise of a savior. Paul echoes it at the end of Romans.",
  },
  {
    id: "messiah-from-judah",
    title: "The scepter shall not depart from Judah",
    otReference: { book: "Genesis", chapter: 49, verseStart: 10 },
    otText:
      "The scepter will not depart from Judah, nor the staff from between his feet, until Shiloh comes and the allegiance of the nations is his.",
    ntFulfillment: { book: "Hebrews", chapter: 7, verseStart: 14 },
    ntText: "For it is clear that our Lord descended from Judah, a tribe as to which Moses said nothing about priests.",
    status: "fulfilled",
    category: "Messianic",
    notes:
      "Hebrews points out that Jesus came from the tribe of Judah, the tribe of the kings. What Shiloh means is uncertain. Another translation is “until the one to whom tribute belongs.”",
  },
  {
    id: "prophet-like-moses",
    title: "A prophet like Moses will arise",
    otReference: { book: "Deuteronomy", chapter: 18, verseStart: 15 },
    otText:
      "The LORD your God will raise up for you a prophet like me from among your brothers. You must listen to him.",
    ntFulfillment: { book: "Acts", chapter: 3, verseStart: 22 },
    ntText:
      "For Moses said, ‘The Lord your God will raise up for you a prophet like me from among your brothers. You must listen to Him in everything He tells you.",
    status: "fulfilled",
    category: "Messianic",
    notes: "Peter quotes this in the temple courts and applies it to Jesus.",
  },
  {
    id: "davidic-covenant",
    title: "David's house and throne will endure forever",
    otReference: { book: "2 Samuel", chapter: 7, verseStart: 16 },
    otText: "Your house and kingdom will endure forever before Me, and your throne will be established forever.",
    ntFulfillment: { book: "Luke", chapter: 1, verseStart: 32, verseEnd: 33 },
    ntText:
      "He will be great and will be called the Son of the Most High. The Lord God will give Him the throne of His father David, and He will reign over the house of Jacob forever. His kingdom will never end!",
    status: "partial",
    category: "Messianic",
    notes:
      "Gabriel uses these words when he tells Mary about her son. The New Testament presents the reign as begun and not yet complete.",
  },
  {
    id: "virgin-birth",
    title: "A virgin will conceive and bear a son",
    otReference: { book: "Isaiah", chapter: 7, verseStart: 14 },
    otText:
      "Therefore the Lord Himself will give you a sign: Behold, the virgin will be with child and give birth to a son, and will call Him Immanuel.",
    ntFulfillment: { book: "Matthew", chapter: 1, verseStart: 22, verseEnd: 23 },
    ntText:
      "All this took place to fulfill what the Lord had said through the prophet: “Behold, the virgin will be with child and will give birth to a son, and they will call Him Immanuel” (which means, “God with us”).",
    status: "fulfilled",
    category: "Messianic",
    notes:
      "Matthew quotes Isaiah's sign in his account of the birth of Jesus. The Hebrew word means a young woman, and the Greek translation Matthew follows says virgin. Many scholars think the sign was first about a child in the days of King Ahaz.",
  },
  {
    id: "bethlehem-birth",
    title: "The ruler will come from Bethlehem",
    otReference: { book: "Micah", chapter: 5, verseStart: 2 },
    otText:
      "But you, Bethlehem Ephrathah, who are small among the clans of Judah, out of you will come forth for Me One to be ruler over Israel—One whose origins are of old, from the days of eternity.",
    ntFulfillment: { book: "Matthew", chapter: 2, verseStart: 1 },
    ntText:
      "After Jesus was born in Bethlehem in Judea, during the time of King Herod, Magi from the east arrived in Jerusalem",
    status: "fulfilled",
    category: "Messianic",
    notes:
      "When Herod asks where the Messiah is to be born, the priests and scribes answer with this verse (Matthew 2:5-6).",
  },
  {
    id: "suffering-servant",
    title: "The Servant will be pierced for our transgressions",
    otReference: { book: "Isaiah", chapter: 53, verseStart: 5 },
    otText:
      "But He was pierced for our transgressions, He was crushed for our iniquities; the punishment that brought us peace was upon Him, and by His stripes we are healed.",
    ntFulfillment: { book: "1 Peter", chapter: 2, verseStart: 24 },
    ntText:
      "He Himself bore our sins in His body on the tree, so that we might die to sin and live to righteousness. “By His stripes you are healed.”",
    status: "fulfilled",
    category: "Messianic",
    notes:
      "The New Testament quotes this chapter again and again. Peter uses this verse about the cross. Most Jewish interpreters since the Middle Ages have read the Servant as the people of Israel.",
  },
  {
    id: "triumphal-entry",
    title: "The king comes riding on a donkey",
    otReference: { book: "Zechariah", chapter: 9, verseStart: 9 },
    otText:
      "Rejoice greatly, O Daughter of Zion! Shout in triumph, O Daughter of Jerusalem! See, your King comes to you, righteous and victorious, humble and riding on a donkey, on a colt, the foal of a donkey.",
    ntFulfillment: { book: "Matthew", chapter: 21, verseStart: 5 },
    ntText:
      "Say to the Daughter of Zion, ‘See, your King comes to you, gentle and riding on a donkey, on a colt, the foal of a donkey.’",
    status: "fulfilled",
    category: "Messianic",
    notes: "Matthew quotes Zechariah in telling how Jesus rode into Jerusalem.",
  },
  {
    id: "thirty-pieces",
    title: "Betrayed for thirty pieces of silver",
    otReference: { book: "Zechariah", chapter: 11, verseStart: 12, verseEnd: 13 },
    otText:
      "Then I told them, “If it seems right to you, give me my wages; but if not, keep them.” So they weighed out my wages, thirty pieces of silver. And the LORD said to me, “Throw it to the potter”—this magnificent price at which they valued me. So I took the thirty pieces of silver and threw them to the potter in the house of the LORD.",
    ntFulfillment: { book: "Matthew", chapter: 27, verseStart: 9, verseEnd: 10 },
    ntText:
      "Then what was spoken through Jeremiah the prophet was fulfilled: “They took the thirty pieces of silver, the price set on Him by the people of Israel, and they gave them for the potter’s field, as the Lord had commanded me.”",
    status: "fulfilled",
    category: "Messianic",
    notes: "Matthew names Jeremiah, but the thirty pieces and the potter are closest to Zechariah.",
  },
  {
    id: "pierced-one",
    title: "They will look on him whom they pierced",
    otReference: { book: "Zechariah", chapter: 12, verseStart: 10 },
    otText:
      "Then I will pour out on the house of David and on the people of Jerusalem a spirit of grace and prayer, and they will look on Me, the One they have pierced. They will mourn for Him as one mourns for an only child, and grieve bitterly for Him as one grieves for a firstborn son.",
    ntFulfillment: { book: "John", chapter: 19, verseStart: 37 },
    ntText: "And, as another Scripture says: “They will look on the One they have pierced.”",
    status: "fulfilled",
    category: "Messianic",
    notes: "John quotes this after a soldier pierces Jesus' side with a spear.",
  },
  {
    id: "resurrection",
    title: "You will not abandon my soul to Sheol",
    otReference: { book: "Psalms", chapter: 16, verseStart: 10 },
    otText: "For You will not abandon my soul to Sheol, nor will You let Your Holy One see decay.",
    ntFulfillment: { book: "Acts", chapter: 2, verseStart: 31 },
    ntText:
      "Foreseeing this, David spoke about the resurrection of the Christ, that He was not abandoned to Hades, nor did His body see decay.",
    status: "fulfilled",
    category: "Messianic",
    notes: "Peter quotes this psalm at Pentecost and says David was speaking of the Christ.",
  },
  {
    id: "new-covenant",
    title: "A new covenant will be made",
    otReference: { book: "Jeremiah", chapter: 31, verseStart: 33 },
    otText:
      "But this is the covenant I will make with the house of Israel after those days, declares the LORD. I will put My law in their minds and inscribe it on their hearts. And I will be their God, and they will be My people.",
    ntFulfillment: { book: "Hebrews", chapter: 8, verseStart: 6 },
    ntText:
      "Now, however, Jesus has received a much more excellent ministry, just as the covenant He mediates is better and is founded on better promises.",
    status: "fulfilled",
    category: "Messianic",
    notes: "Jesus speaks of the new covenant at the Last Supper, and Hebrews 8 quotes Jeremiah's promise in full.",
  },
  {
    id: "spirit-poured",
    title: "The Spirit will be poured out on all flesh",
    otReference: { book: "Joel", chapter: 2, verseStart: 28 },
    otText:
      "And afterward, I will pour out My Spirit on all people. Your sons and daughters will prophesy, your old men will dream dreams, your young men will see visions.",
    ntFulfillment: { book: "Acts", chapter: 2, verseStart: 16, verseEnd: 17 },
    ntText:
      "No, this is what was spoken by the prophet Joel: ‘In the last days, God says, I will pour out My Spirit on all people. Your sons and daughters will prophesy, your young men will see visions, your old men will dream dreams.",
    status: "partial",
    category: "Messianic",
    notes:
      "Peter says at Pentecost that this is what Joel meant. The signs in the sky that Joel goes on to describe are usually taken as still to come.",
  },
  {
    id: "exile-babylon",
    title: "Judah will be exiled for seventy years",
    otReference: { book: "Jeremiah", chapter: 25, verseStart: 11 },
    otText:
      "And this whole land will become a desolate wasteland, and these nations will serve the king of Babylon for seventy years.",
    ntFulfillment: { book: "Ezra", chapter: 1, verseStart: 1 },
    ntText:
      "In the first year of Cyrus king of Persia, to fulfill the word of the LORD spoken through Jeremiah, the LORD stirred the spirit of Cyrus king of Persia to send a proclamation throughout his kingdom and to put it in writing as follows",
    status: "fulfilled",
    category: "Judgment",
    notes: "From the first captives in 605 BC to the decree of Cyrus in 538 BC is a little under seventy years.",
  },
  {
    id: "cyrus-named",
    title: "Cyrus will be named and used by the LORD",
    otReference: { book: "Isaiah", chapter: 44, verseStart: 28 },
    otText:
      "Who says of Cyrus, ‘My shepherd will fulfill all that I desire,’ who says of Jerusalem, ‘She will be rebuilt,’ and of the temple, ‘Let its foundation be laid.’",
    status: "fulfilled",
    category: "Restoration",
    notes:
      "On the traditional dating Isaiah names Cyrus about 150 years before his decree. Many scholars date this part of the book to Cyrus's own lifetime.",
  },
  {
    id: "nineveh-fall",
    title: "Nineveh will fall and rise no more",
    otReference: { book: "Nahum", chapter: 1, verseStart: 8 },
    otText: "But with an overwhelming flood He will make an end of Nineveh and pursue His enemies into darkness.",
    status: "fulfilled",
    category: "Judgment",
    notes:
      "The Medes and Babylonians took Nineveh in 612 BC. Diodorus, a Greek historian writing centuries later, says a flood broke down part of the wall.",
  },
  {
    id: "gentiles-in",
    title: "The nations will be blessed in Abraham",
    otReference: { book: "Genesis", chapter: 12, verseStart: 3 },
    otText:
      "I will bless those who bless you and curse those who curse you; and all the families of the earth will be blessed through you.",
    ntFulfillment: { book: "Galatians", chapter: 3, verseStart: 8 },
    ntText:
      "The Scripture foresaw that God would justify the Gentiles by faith, and foretold the gospel to Abraham: “All nations will be blessed through you.”",
    status: "partial",
    category: "Gentiles",
    notes: "Paul reads this promise as the gospel announced ahead of time: people of every nation blessed by faith.",
  },
  {
    id: "dry-bones",
    title: "Dry bones will live",
    otReference: { book: "Ezekiel", chapter: 37, verseStart: 5 },
    otText:
      "This is what the Lord GOD says to these bones: I will cause breath to enter you, and you will come to life.",
    status: "partial",
    category: "Israel",
    notes:
      "The chapter itself explains the vision as Israel brought back to its land (37:11-14). Many Christians also see in it the resurrection of the dead.",
  },
  {
    id: "son-of-man-kingdom",
    title: "The Son of Man will receive an everlasting kingdom",
    otReference: { book: "Daniel", chapter: 7, verseStart: 13, verseEnd: 14 },
    otText:
      "In my vision in the night I continued to watch, and I saw One like the Son of Man coming with the clouds of heaven. He approached the Ancient of Days and was led into His presence. And He was given dominion, glory, and kingship, that the people of every nation and language should serve Him. His dominion is an everlasting dominion that will not pass away, and His kingdom is one that will never be destroyed.",
    ntFulfillment: { book: "Matthew", chapter: 26, verseStart: 64 },
    ntText:
      "“You have said it yourself,” Jesus answered. “But I say to all of you, from now on you will see the Son of Man sitting at the right hand of Power and coming on the clouds of heaven.”",
    status: "partial",
    category: "End Times",
    notes: "Jesus answers the high priest with these words at His trial.",
  },
  {
    id: "new-heavens-earth",
    title: "New heavens and a new earth",
    otReference: { book: "Isaiah", chapter: 65, verseStart: 17 },
    otText:
      "For behold, I will create new heavens and a new earth. The former things will not be remembered, nor will they come to mind.",
    ntFulfillment: { book: "Revelation", chapter: 21, verseStart: 1 },
    ntText:
      "Then I saw a new heaven and a new earth, for the first heaven and earth had passed away, and the sea was no more.",
    status: "future",
    category: "End Times",
    notes: "Revelation ends with the same promise.",
  },
  {
    id: "every-knee",
    title: "Every knee will bow to the LORD",
    otReference: { book: "Isaiah", chapter: 45, verseStart: 23 },
    otText:
      "By Myself I have sworn; truth has gone out from My mouth, a word that will not be revoked: Every knee will bow before Me, every tongue will swear allegiance.",
    ntFulfillment: { book: "Philippians", chapter: 2, verseStart: 10, verseEnd: 11 },
    ntText:
      "That at the name of Jesus every knee should bow, in heaven and on earth and under the earth, and every tongue confess that Jesus Christ is Lord, to the glory of God the Father.",
    status: "future",
    category: "End Times",
    notes: "Paul takes words that God says of Himself in Isaiah and uses them of Jesus.",
  },
  {
    id: "knowledge-of-the-lord",
    title: "The earth will be full of the knowledge of the LORD",
    otReference: { book: "Habakkuk", chapter: 2, verseStart: 14 },
    otText: "For the earth will be filled with the knowledge of the glory of the LORD as the waters cover the sea.",
    status: "future",
    category: "End Times",
    notes: "The verse stands in the middle of five woes against a violent empire.",
  },
];
