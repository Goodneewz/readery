export interface AuthorBook {
  title: string;
  year: number;
  pages: number;
  cover?: string;
}

export interface AuthorQuote {
  text: string;
  book: string;
}

export interface Author {
  id: string;
  name: string;
  initials: string;
  origin: string;
  era: string;
  genres: string[];
  accent: string;
  bio: string;
  books: AuthorBook[];
  quotes: AuthorQuote[];
}

const isbn = (n: string) => `https://covers.openlibrary.org/b/isbn/${n}-M.jpg`;

export const AUTHORS: Author[] = [
  {
    id: "chimamanda-ngozi-adichie",
    name: "Chimamanda Ngozi Adichie",
    initials: "CA",
    origin: "Enugu, Nigeria",
    era: "Contemporary",
    genres: ["Literary Fiction", "Essays"],
    accent: "#b4532a",
    bio: "Novelist and essayist whose luminous storytelling explores identity, family, history, and the many textures of modern Nigerian life.",
    books: [
      { title: "Purple Hibiscus", year: 2003, pages: 307, cover: isbn("9781616202415") },
      { title: "Half of a Yellow Sun", year: 2006, pages: 543, cover: isbn("9781400095209") },
      { title: "Americanah", year: 2013, pages: 477, cover: isbn("9780307455925") },
    ],
    quotes: [
      { text: "The single story creates stereotypes, and the problem with stereotypes is not that they are untrue, but that they are incomplete.", book: "The Danger of a Single Story" },
      { text: "Silence is a heavy thing, a thing that can swallow you whole if you let it.", book: "Purple Hibiscus" },
      { text: "The world was big enough for her to find a place where she did not have to shrink.", book: "Americanah" },
    ],
  },
  {
    id: "chinua-achebe",
    name: "Chinua Achebe",
    initials: "CA",
    origin: "Ogidi, Nigeria",
    era: "Modern Classic",
    genres: ["Classic Fiction", "Essays"],
    accent: "#4d6a4f",
    bio: "Father of modern African literature, remembered for his spare, resonant prose and unflinching portraits of tradition and change.",
    books: [
      { title: "Things Fall Apart", year: 1958, pages: 209, cover: isbn("9780385474542") },
      { title: "No Longer at Ease", year: 1960, pages: 170, cover: isbn("9780385474559") },
      { title: "Arrow of God", year: 1964, pages: 230, cover: isbn("9780385014809") },
    ],
    quotes: [
      { text: "Until the lions have their own historians, the history of the hunt will always glorify the hunter.", book: "Home and Exile" },
      { text: "Proverbs are the palm-oil with which words are eaten.", book: "Things Fall Apart" },
      { text: "When we gather together in the moonlit village ground it is not because of the moon. It is good for kinsmen to do so.", book: "Things Fall Apart" },
    ],
  },
  {
    id: "james-clear",
    name: "James Clear",
    initials: "JC",
    origin: "Ohio, USA",
    era: "Contemporary",
    genres: ["Self-Development", "Psychology"],
    accent: "#2b3a55",
    bio: "Writer and speaker focused on small, compounding habits, decision-making, and the quiet systems that shape our days.",
    books: [
      { title: "Atomic Habits", year: 2018, pages: 320, cover: isbn("9780735211292") },
    ],
    quotes: [
      { text: "You do not rise to the level of your goals. You fall to the level of your systems.", book: "Atomic Habits" },
      { text: "Every action you take is a vote for the type of person you wish to become.", book: "Atomic Habits" },
      { text: "Small habits don't add up. They compound.", book: "Atomic Habits" },
    ],
  },
  {
    id: "ben-okri",
    name: "Ben Okri",
    initials: "BO",
    origin: "Minna, Nigeria",
    era: "Contemporary",
    genres: ["Magical Realism", "Poetry"],
    accent: "#7a5c3d",
    bio: "Booker Prize-winning novelist and poet blending myth, dream, and everyday resilience into luminous, lyrical fiction.",
    books: [
      { title: "The Famished Road", year: 1991, pages: 500, cover: isbn("9780385425131") },
      { title: "Songs of Enchantment", year: 1993, pages: 297, cover: isbn("9780385471558") },
    ],
    quotes: [
      { text: "The most authentic thing about us is our capacity to create, to overcome, to endure, to transform, to love and to be greater than our suffering.", book: "The Famished Road" },
      { text: "Stories can conquer fear, you know. They can make the heart bigger.", book: "The Famished Road" },
    ],
  },
  {
    id: "tara-westover",
    name: "Tara Westover",
    initials: "TW",
    origin: "Idaho, USA",
    era: "Contemporary",
    genres: ["Memoir", "History"],
    accent: "#6b4f6e",
    bio: "Historian and memoirist whose debut work chronicles self-invention, education, and the quiet ache of belonging.",
    books: [
      { title: "Educated", year: 2018, pages: 334, cover: isbn("9780399590504") },
    ],
    quotes: [
      { text: "You can love someone and still choose to say goodbye to them.", book: "Educated" },
      { text: "My life was narrated for me by others. Their voices were forceful, emphatic, absolute.", book: "Educated" },
    ],
  },
  {
    id: "paulo-coelho",
    name: "Paulo Coelho",
    initials: "PC",
    origin: "Rio de Janeiro, Brazil",
    era: "Contemporary",
    genres: ["Fable", "Spirituality"],
    accent: "#8c6239",
    bio: "Brazilian lyricist and novelist whose allegorical tales invite readers to slow down, listen, and follow their quiet curiosity.",
    books: [
      { title: "The Alchemist", year: 1988, pages: 208, cover: isbn("9780062315007") },
      { title: "Brida", year: 1990, pages: 256, cover: isbn("9780061578953") },
    ],
    quotes: [
      { text: "When we strive to become better than we are, everything around us becomes better too.", book: "The Alchemist" },
      { text: "Tell your heart that the fear of suffering is worse than the suffering itself.", book: "The Alchemist" },
    ],
  },
];
