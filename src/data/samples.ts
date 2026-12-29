export type LibraryCollection =
  | "Indian Philosophy"
  | "Fables & Wit"
  | "Poetry & Aesthetics"
  | "World Classics"
  | "Science & Curiosity";

export type ReadingDifficulty = "Accessible" | "Reflective" | "Dense";

export const LIBRARY_COLLECTIONS: readonly LibraryCollection[] = [
  "Indian Philosophy",
  "Fables & Wit",
  "Poetry & Aesthetics",
  "World Classics",
  "Science & Curiosity",
];

export type SampleChapter = {
  id: string;
  title: string;
  author: string;
  year: string;
  collection: LibraryCollection;
  origin: string;
  theme: string;
  readingTimeMinutes: number;
  wordCount: number;
  difficulty: ReadingDifficulty;
  tags: readonly string[];
  suggestedQuestion: string;
  relatedIds: readonly string[];
  text: string;
};

type SampleChapterSeed = Omit<SampleChapter, "wordCount" | "readingTimeMinutes">;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const sampleChapterSeeds: SampleChapterSeed[] = [
  {
    id: "meditations",
    title: "Meditations: On Attention and Control",
    author: "Marcus Aurelius",
    year: "c. 175 CE",
    collection: "World Classics",
    origin: "Rome",
    theme: "Stoic attention and control",
    difficulty: "Reflective",
    tags: ["stoicism", "attention", "discipline", "control", "virtue"],
    suggestedQuestion:
      "What separates external circumstances from the quality of attention Marcus Aurelius asks us to govern?",
    relatedIds: ["sadhana", "self-reliance"],
    text: "Begin the day by expecting to meet people who are difficult, impatient, or mistaken. The Stoic observation is not a prediction of failure; it is a reminder that other minds act from beliefs they consider reasonable. Their judgment is not yours to command. What is yours is the quality of attention you bring to the moment and the judgment you form before you act.\n\nMarcus Aurelius taught that freedom begins in this separation. External events arrive without asking permission. Reputation can rise or fall. Plans can break. A body can become tired or ill. None of these proves that the present has defeated the will. The deepest practice is to choose a response grounded in virtue: justice toward others, courage in difficulty, temperance in desire, and wisdom in deciding what matters.\n\nThis does not mean retreating from ordinary work or feeling nothing about loss. It means refusing to make the world's noise the ruler of the inner life. Return attention to the task in front of you. Act fairly, speak precisely, and let praise or blame pass without changing your purpose. The mind becomes strong not by controlling every outcome, but by recognizing where control begins and ends.\n\nConsider how much energy leaks away in rehearsing conversations that never occur, or in arguing silently with the weather, with delays, or with the stubbornness of strangers. Whenever you withdraw that energy and place it back into the present hour, the mind grows quieter and sharper. Small acts of restraint become a kind of quiet architecture, holding character steady when circumstances shift without warning.\n\nIn his private camp notes, written far from the comforts of Rome, the emperor kept returning to the same discipline: do not waste the remaining hours complaining about what human nature cannot avoid. Examine every impression as though it were a simple tool placed upon a workbench. Strip away rumor and exaggeration, see what the moment truly requires, and give that requirement your undivided skill.\n\nA useful test is to ask, after any difficult hour, which part was truly within your power. You could choose preparation, patience, and care. You could choose whether to answer cruelty with cruelty or to keep a promise under pressure. Everything else belongs to circumstances. Use the time available to practice the response that strengthens character. This is the Stoic lesson: attention is more powerful than anxiety, and deliberate action can turn a troubled day into a training in freedom.",
  },
  {
    id: "panchatantra",
    title: "The Monkey and the Crocodile",
    author: "Panchatantra",
    year: "c. 200 BCE",
    collection: "Fables & Wit",
    origin: "Ancient India",
    theme: "Strategic wit and trust",
    difficulty: "Accessible",
    tags: ["fable", "trust", "wit", "friendship", "judgment"],
    suggestedQuestion:
      "How does the fable show that cleverness without character damages the trust that makes alliance possible?",
    relatedIds: ["lion-makers", "hitopadesha"],
    text: "A clever monkey lived in a fruit tree beside a river. Each day, a crocodile came to rest nearby, and the two became friends. The monkey shared the sweetest fruit of the tree, while the crocodile spoke of life beneath the water. Their friendship crossed an ordinary boundary: one belonged to the branches and one to the river.\n\nAt home, the crocodile spoke of his companion's kindness. His wife grew curious and, when curiosity became desire, she demanded the monkey's heart. She believed that friendship had made the monkey loyal and that his heart must therefore be extraordinary. The crocodile loved his wife but was ashamed to betray his friend. Yet persuasion wore down his hesitation. He invited the monkey to ride across the river, promising a pleasant visit, and hid his purpose until they reached deep water.\n\nWhen the crocodile revealed the plan, the monkey did not plead or fight. He said that he had left his heart hanging safely in the fig tree and would need to return for it. Trusting the trick, the crocodile turned back. The monkey climbed the tree and refused to descend. His wit had not removed danger, but it had preserved time and distance. He understood that danger can be hidden inside a familiar face, and that a request from the powerful may be a trap.\n\nFrom the safety of the high branch, the monkey reminded the crocodile that a single breach of loyalty undoes years of shared warmth. Sweet words offered in the middle of the river cannot repair what deceit has broken. Even after the crocodile apologized and begged for another chance, the monkey knew that returning to the water would mistake politeness for safety.\n\nThe fable does not celebrate intelligence alone. The crocodile's weakness is moral as well as strategic: he chooses a harmful demand over friendship and truth. The monkey's success comes from thinking clearly while fear presses him. Together, their story asks whether cleverness can be separated from character. The answer is that useful wisdom includes judgment, restraint, and loyalty; strategy without conscience may save an immediate goal while destroying the trust that made it possible.",
  },
  {
    id: "sadhana",
    title: "Sadhana: Joy in Work",
    author: "Rabindranath Tagore",
    year: "1913",
    collection: "Indian Philosophy",
    origin: "Bengal, India",
    theme: "Joy, work, and mindfulness",
    difficulty: "Reflective",
    tags: ["tagore", "work", "joy", "mindfulness", "freedom"],
    suggestedQuestion:
      "Why does Tagore argue that freedom arrives through generous responsibility rather than escape from ordinary work?",
    relatedIds: ["karma-yoga", "gitanjali"],
    text: "Tagore begins with a simple but demanding idea: life is not divided cleanly between work and worship. When a person accepts the world as a place of relationship rather than possession, ordinary labor can become a form of attention. The tree, the field, the child, and the unknown traveler are not obstacles placed before the self. They are invitations to discover what it means to belong.\n\nModern experience often measures a day by output and judges the worker by the speed of finishing. Tagore asks instead whether work can reveal joy. The laborer may be tired, but fatigue does not make the work empty. Meaning grows when action is offered beyond the narrow appetite for reward or praise. Such work creates a rhythm: the hand moves, the mind notices, and both remain connected to the larger world.\n\nMindfulness in this vision is not escape from the world. It is the ability to meet the world without arrogance. A clear mind does not insist that every event be arranged for personal comfort. It sees that each task has a limit, that relationships require patience, and that beauty often appears in what routine overlooks. Gratitude becomes practical. The work itself is worthy of care because it joins one person to many others.\n\nTagore compares this spirit to music. A single note insists only on itself, yet when it accepts its place within a melody, it gains a richness it could never achieve alone. In the same way, human effort loses its cramped anxiety when it serves something wider than private ambition. Fatigue still comes, and difficulties remain, but bitterness dissolves when work is understood as participation.\n\nTagore's larger message is that freedom is not achieved by separating the self from responsibility. Freedom arrives when the inner life becomes generous enough to act without resentment. Then the day's smallest duties can carry purpose. A meal prepared carefully, a lesson taught patiently, or a field tended season by season all participate in the same widening of thought. Joy is not always pleasure. It can be the deep peace of doing what belongs to us with attention, humility, and hope.",
  },
  {
    id: "karma-yoga",
    title: "Karma Yoga: The Secret of Work",
    author: "Swami Vivekananda",
    year: "1896",
    collection: "Indian Philosophy",
    origin: "Kolkata, India",
    theme: "Non-attachment and selfless action",
    difficulty: "Reflective",
    tags: ["karma", "duty", "non-attachment", "vivekananda", "service"],
    suggestedQuestion:
      "How does working like a master rather than a slave change both the quality of action and the state of the mind?",
    relatedIds: ["sadhana", "upanishads"],
    text: "Helping others physically, by removing their physical needs, is indeed great, but the help is greater according as the need is greater and according as the help is far-reaching. If a man's wants can be removed for an hour, it is helping him indeed; if his wants can be removed for a year, it will be more; but if his wants can be removed forever, it is surely the greatest help that can be given him. Spiritual knowledge is the only thing that can destroy our miseries forever.\n\nYet before knowledge matures, character is shaped by work. Every action we perform leaves an impression upon the mind, and the sum total of these impressions makes up what we call character. When a person works incessantly from selfish desire, every effort binds the mind tighter to fear, bargaining, and disappointment. When the same person works with steadiness and without anxious grasping for return, the work itself becomes a discipline of freedom.\n\nVivekananda draws a sharp contrast between the slave and the master. The slave works because driven by compulsion, longing, or the dread of loss; the mind is restless, forever counting what it will gain. The master works from fullness, giving complete energy to the task because the task is worth doing well. Work done with unattached love brings calm efficiency rather than exhaustion.\n\nDo not let the world's applause or ingratitude dictate your steadiness. If you do good merely as a bargain, expecting gratitude in exchange, you are bound to suffer whenever people forget. Treat service as a privilege rather than a loan. The sun shines and the river flows without presenting an invoice at dusk; in a smaller measure, human action discovers its quiet dignity when it gives without demanding repayment.\n\nThe secret of work is therefore not indifference. It is the union of intense effort with inner poise. Put your whole heart into the labor of the hour, neglect no detail, and refuse to surrender to laziness. Then, when the work is finished, release the anxiety of owning the outcome. In that balance between wholehearted action and serene detachment lies the enduring strength of Karma Yoga.",
  },
  {
    id: "upanishads",
    title: "Katha Upanishad: The Chariot Analogy",
    author: "Ancient India",
    year: "c. 500 BCE",
    collection: "Indian Philosophy",
    origin: "Northern India",
    theme: "Intellect, senses, and self-mastery",
    difficulty: "Dense",
    tags: ["upanishad", "chariot", "intellect", "senses", "self-mastery"],
    suggestedQuestion:
      "In the chariot metaphor, why is restraining the mind alone insufficient without a steady charioteer?",
    relatedIds: ["karma-yoga", "meditations"],
    text: "Know the Self as the lord of the chariot, and the body as the chariot itself. Know the intellect as the charioteer, and the mind as the reins. The senses, they say, are the horses, and the objects of sense are the roads over which those horses run. Wise teachers call the Self, joined with body, senses, and mind, the enjoyer of experience.\n\nNow watch what happens along the road. He who has no clear discrimination and whose mind is always unrestrained finds his senses unruly, like the wild horses of a careless charioteer. They drag the carriage off the path, lured by every passing sight, sound, or promise of quick pleasure. Movement continues, and energy is spent in abundance, yet the journey ends far from the destination.\n\nBy contrast, he who possesses steady discrimination and keeps his mind firmly collected finds his senses obedient, like well-trained horses beneath a skilled hand. The horses are not destroyed or starved; their strength is directed. The chariot moves smoothly along the chosen road, carrying its passenger through changing terrain without tipping into confusion or regret.\n\nThe analogy reveals a subtle order of responsibility. Often a person tries to fight the horses directly, blaming desire or distraction for every stumble, while leaving the reins slack and the charioteer asleep. Real self-mastery begins higher up. When the intellect grows lucid and judges truly what endures and what fades, it holds the reins of attention firmly. Then the horses naturally follow a coherent rhythm.\n\nThink of how modern life multiplies the roads before the carriage. Every hour brings fresh signals designed to pull the horses sideways. Without a waking charioteer, speed merely multiplies the distance from our true aim. Yet the Upanishad does not counsel gloom or harshness; it offers craft. Learn the temperament of your own mind, steady the reins with patient daily practice, and notice how vitality grows when scattered impulses begin pulling in one direction.\n\nHigher than the senses are their objects; higher than the objects is the mind; higher than the mind is the discriminating intellect; and higher still is the quiet Self that witnesses the entire journey. To step back from impulsive haste and ask who is holding the reins is the first act of wisdom. The path ahead is narrow, as the ancient verse warns, sharp as a razor's edge, yet the traveler who trains intellect, mind, and senses together walks with poise, clarity, and enduring peace.",
  },
  {
    id: "lion-makers",
    title: "The Lion Makers",
    author: "Panchatantra",
    year: "c. 200 BCE",
    collection: "Fables & Wit",
    origin: "Ancient India",
    theme: "Book learning vs. common sense",
    difficulty: "Accessible",
    tags: ["fable", "wisdom", "common-sense", "science", "hubris"],
    suggestedQuestion:
      "What warning does The Lion Makers offer to people who prize technical skill above practical judgment?",
    relatedIds: ["panchatantra", "origin-species"],
    text: "In a certain town lived four young men who were close friends. Three of them had mastered every branch of scholarship, studying grammar, ritual, and ancient treatises until their minds shone with learning. Yet they possessed little common sense. The fourth friend had no great talent for books, though he had sharp eyes, steady nerves, and sound practical judgment.\n\nOne day the friends resolved to travel abroad and win honor with their abilities. As they walked through a dense forest, they came upon a scatter of bleached bones beneath the trees. The first scholar examined them and declared that they belonged to a lion. Proud of his mastery, he proposed a test: each of them would use his learning to restore the creature to life.\n\nThe first friend spoke a formula and assembled the skeleton accurately, fitting limb to spine and jaw to skull. The second friend added sinew, flesh, blood, and golden fur until a silent lion lay upon the forest floor. When the third scholar prepared to breathe life into the body, the fourth friend stepped forward and warned them to stop. This is a lion, he said. If you give it breath, it will turn and kill every one of us.\n\nThe scholars laughed at his caution. They called him timid and ignorant, accusing him of envying their brilliance. Seeing that pride had closed their ears, the fourth friend said calmly, Wait a moment until I climb this tall tree. Once he was safely among the highest branches, the third scholar completed his spell. The lion rose, shook its mane, and sprang upon the three learned men.\n\nNotice how swiftly vanity turned a shared journey into a contest. Each scholar was eager to outshine the others, forgetting that every skill operates inside a living world with real consequences. The fourth friend won no applause for refusing to compete, yet his quiet realism saved his life while the forest echoed with his companions' mistake.\n\nWhen the forest fell quiet again, the fourth friend climbed down and walked home alone. The tale does not mock scholarship, nor does it praise ignorance. Learning gives powerful tools for assembling facts and solving difficult problems. Yet knowledge divorced from foresight and humility easily builds dangers it cannot control. True wisdom keeps judgment beside skill, asking not only whether something can be made, but what will happen once it walks.",
  },
  {
    id: "hitopadesha",
    title: "The Deer, the Crow, and the Jackal",
    author: "Hitopadesha",
    year: "c. 10th century",
    collection: "Fables & Wit",
    origin: "Bengal, India",
    theme: "Discernment in friendship",
    difficulty: "Accessible",
    tags: ["hitopadesha", "friendship", "flattery", "trust", "caution"],
    suggestedQuestion:
      "Why did the crow suspect the jackal's sudden warmth faster than the trusting deer?",
    relatedIds: ["panchatantra", "lion-makers"],
    text: "In a quiet woodland lived a plump deer and a watchful crow who had been loyal companions for years. One morning a lean jackal noticed the deer grazing in a sunlit clearing. Hungry and patient, the jackal chose flattery over force. He approached with lowered head, praised the deer's grace, and asked to become his friend.\n\nThe gentle deer welcomed the newcomer and led him toward his resting place beneath a great spreading tree. From a branch above, the crow observed the pair and asked who the stranger was. When the deer introduced the jackal as a new companion, the crow shook his head. Friendship, he reminded the deer, should not be granted hastily to someone whose character and habits are unknown.\n\nThe jackal answered smoothly, insisting that strangers often become the truest allies when kindness is offered freely. Flattered by this tone, the deer defended the jackal, and before long the two began walking together at dusk. Each evening the jackal guided the deer near the borders of a farmer's ripe grain field, tempting him with tender green shoots.\n\nBefore many days passed, the deer stepped straight into a hidden snare laid by the farmer. Struggling in vain, he called out to his new friend to chew through the tough cords. The jackal examined the trap and smiled inwardly, thinking that by morning the farmer would finish the task and leave a feast behind. Aloud, he claimed that a sacred vow prevented him from biting leather until sunrise, and slipped away into the bushes.\n\nThat night the deer discovered the distance between pleasant speech and faithful conduct. Flattery costs nothing in a sunny clearing; it asks for no sacrifice and promises effortless warmth. Yet the crow, who had spoken an uncomfortable warning earlier, had already risked the deer's irritation out of genuine care. It is a rare reader who listens more closely to honest caution than to charming praise.\n\nAt dawn the crow flew out searching for his missing friend and found him trapped and exhausted. Quickly he advised the deer to hold his breath and play dead when the farmer arrived. The farmer untied the snare to lift what he thought was a lifeless carcass, and at the crow's sharp caw the deer leaped up and vanished into the forest. Real companionship proves itself when the snare closes, not when the pasture is sweet.",
  },
  {
    id: "gitanjali",
    title: "Gitanjali: Where the Mind Is Without Fear",
    author: "Rabindranath Tagore",
    year: "1912",
    collection: "Poetry & Aesthetics",
    origin: "Bengal, India",
    theme: "Dignity, truth, and awakening",
    difficulty: "Accessible",
    tags: ["poetry", "freedom", "truth", "reason", "tagore"],
    suggestedQuestion:
      "How does Tagore connect fearless curiosity with the breaking down of narrow domestic walls?",
    relatedIds: ["kabir", "sadhana"],
    text: "Where the mind is without fear and the head is held high; where knowledge is free; where the world has not been broken up into fragments by narrow domestic walls; where words come out from the depth of truth; where tireless striving stretches its arms towards perfection; where the clear stream of reason has not lost its way into the dreary desert sand of dead habit; where the mind is led forward into ever-widening thought and action: into that heaven of freedom, let my country awake.\n\nThese celebrated lines from Gitanjali read like a quiet prayer, yet their architecture is sharply practical. Tagore does not imagine freedom as mere political permission or loud triumph. Freedom begins inside the mind when fear no longer bends thought toward silence or conformity. To hold the head high is not arrogance; it is the natural posture of a person who refuses to let intimidation dictate what may be studied, questioned, or spoken.\n\nNotice how the poem ties truth to openness. Knowledge shrinks whenever communities build narrow walls to protect comfort, status, or old prejudice. Behind those walls, habit disguises itself as wisdom, and the living stream of reason slows into sand. Honest inquiry requires courage because it asks us to examine inherited assumptions without losing affection for the people who handed them down.\n\nTagore also pairs contemplation with effort. Tireless striving does not mean anxious haste; it means sustained craftsmanship, returning patiently to excellence across years rather than chasing quick applause. When speech rises from the depth of truth and effort aims steadily beyond the present self, culture stays alive.\n\nEven the rhythm of the poem mirrors this widening motion. Each clause opens another door, moving from personal courage to shared knowledge, from truthful language to living reason, until the horizon stretches beyond every local boundary. A reader returning to these words in any century hears not a museum piece, but a demanding measure for daily conduct.\n\nIn the closing image, awakening is collective. A single mind cannot fully bloom inside a society ruled by cynicism and dread. By praying for ever-widening thought and action, Tagore invites every reader to build a small clearing of honesty, curiosity, and generosity right where they stand. That quiet discipline of attention is how the poem moves from ink on a page into daily life.",
  },
  {
    id: "kabir",
    title: "Songs of Kabir: The Inner Loom",
    author: "Kabir",
    year: "15th c. (trans. 1915)",
    collection: "Poetry & Aesthetics",
    origin: "Varanasi, India",
    theme: "Direct experience and inner craft",
    difficulty: "Reflective",
    tags: ["kabir", "poetry", "craft", "simplicity", "awareness"],
    suggestedQuestion:
      "Why does Kabir compare ordinary spiritual life to the careful weaving of cloth on a loom?",
    relatedIds: ["gitanjali", "sadhana"],
    text: "Tell me, brother, how can I leave off Maya? When I tied up my ribbons, Maya was there; when I untied them, Maya still sat beside me. I left the busy town and walked to the forest, yet the forest kept my restless habits warm. Kabir speaks plainly: outward costume and dramatic flight cannot cure an inattentive heart.\n\nInstead of escaping to distant peaks, Kabir returns to the metaphor of the weaver's loom, the craft he knew with his own hands. With quiet patience, a weaver draws the warp and weft together, row by row, until a simple sheet of cloth emerges. Notice the wonder hidden inside plain work: the thread holds together because no single pass is rushed, and no knot is left untended in anger.\n\nWhat do we seek in temples of stone or endless disputes over phrasing, while neglecting the breath arriving right now? Like the musk deer wandering frantically through the brush in search of the fragrance it carries within its own body, the human mind searches abroad for a steadiness already waiting inside clear awareness.\n\nKabir's voice is direct, humorous, and unsentimental. He laughs equally at hollow pomp and at harsh self-denial. Real refinement shows itself in truthfulness, gentleness toward neighbors, and the courage to speak plainly when pretension grows loud. A lamp does not argue about darkness; it simply stays lit in the corner of the room.\n\nWhen his songs traveled across towns and villages along northern India's rivers, listeners remembered them precisely because they sounded like speech from the workshop and the courtyard. There is no velvet curtain hiding the insight. Anyone who has repaired a torn shirt, watched water boil in an iron pot, or tried to calm an impatient tongue already holds the materials Kabir uses to teach.\n\nRead slowly, these songs dissolve the false boundary between sacred reflection and everyday work. You need not wait for a perfect monastery or an empty calendar to begin noticing clearly. Hold your loom with steady hands, honor the ordinary person beside you, and discard borrowed boasting. What remains—unforced, candid, and awake—is the fabric worth wearing through every season.",
  },
  {
    id: "self-reliance",
    title: "Self-Reliance: Trust Thyself",
    author: "Ralph Waldo Emerson",
    year: "1841",
    collection: "World Classics",
    origin: "Concord, USA",
    theme: "Independent judgment and courage",
    difficulty: "Dense",
    tags: ["emerson", "independence", "courage", "nonconformity", "voice"],
    suggestedQuestion:
      "What does Emerson mean by calling consistency a hobgoblin of little minds?",
    relatedIds: ["meditations", "gitanjali"],
    text: "There is a time in every person's education when one arrives at the conviction that envy is ignorance; that imitation is suicide; that one must take oneself for better, for worse, as one's portion; that though the wide universe is full of good, no kernel of nourishing corn can come to a person except through toil bestowed on the plot of ground given to till.\n\nTo believe your own thought, to believe that what is true for you in your private heart is true for all people—that is genius. Speak your latent conviction, and it shall become the universal sense. Yet too often we dismiss our own quiet insights because they arrived without an external seal of approval. Tomorrow a stranger will say with masterly good sense precisely what we have thought and felt all the time, and we shall be forced to take with shame our own opinion from another.\n\nTrust thyself: every heart vibrates to that iron string. Accept the place the world has found for you, the society of your contemporaries, and the connection of events. Great thinkers have always done so, confiding themselves childlike to the spirit of their age. Society everywhere tends to encourage conformity in exchange for comfort, yet it is easy in the world to live after the world's opinion, and easy in solitude to live after your own; the great soul keeps the independence of solitude right in the middle of the crowd.\n\nThe other terror that scares us from self-trust is our consistency—a reverence for our past act or word because the eyes of others have no other data for computing our orbit than our past acts, and we are loath to disappoint them. Speak what you think now in hard words, and tomorrow speak what tomorrow thinks in hard words again, though it contradict everything you said today.\n\nEvery season of reading and experience tests whether we have grown or merely repeated yesterday's phrases. Emerson urges us to prefer living honesty over tidy symmetry. A tree does not apologize when new rings widen its trunk; it grows outward by keeping faith with the present light.\n\nTrue originality is never mere stubbornness or contempt for teachers. It is the willingness to learn widely while refusing to rent out your conscience. Read deeply, hear every argument fairly, and then bring back an honest verdict from your own judgment.",
  },
  {
    id: "origin-species",
    title: "On the Origin of Species: The Tangled Bank",
    author: "Charles Darwin",
    year: "1859",
    collection: "Science & Curiosity",
    origin: "England",
    theme: "Observation, interdependence, and wonder",
    difficulty: "Reflective",
    tags: ["darwin", "biology", "ecology", "observation", "evolution"],
    suggestedQuestion:
      "How does Darwin's description of a tangled bank turn small natural details into evidence of vast interdependence?",
    relatedIds: ["faraday-candle", "lion-makers"],
    text: "It is interesting to contemplate an entangled bank, clothed with many plants of many kinds, with birds singing on the bushes, with various insects flitting about, and with worms crawling through the damp earth, and to reflect that these elaborately constructed forms, so different from each other, and dependent on each other in so complex a manner, have all been produced by laws acting around us.\n\nAt first glance a roadside hedge or shaded riverbank looks disorderly, even trivial. A hurried traveler passes by without noticing the quiet negotiations occurring beneath every leaf. Yet patient observation reveals an intricate architecture of mutual dependence. Roots hold soil against rain; fallen leaves feed fungi and earthworms; insects carry pollen from blossom to blossom; birds keep insect numbers in balance while scattering seeds across new ground.\n\nDarwin understood that wonder grows sharpest when we attend to small, repeated processes over immense spans of time. Great transformations rarely require sudden miracles; they accumulate through modest variations, quiet persistence, and constant testing against changing conditions. The shape of a beak, the curl of a vine, or the timing of a flower's opening records countless seasons of adaptation.\n\nSuch a vision humbles human vanity while elevating curiosity. Every living creature carries a lineage stretching back further than memory or recorded history. From the war of nature, from famine and death, the most exalted forms we are capable of conceiving have directly followed. There is grandeur in this view of life, with its several powers having been originally breathed into a few forms or into one; and that, whilst this planet has gone cycling on according to the fixed law of gravity, from so simple a beginning endless forms most beautiful and most wonderful have been, and are being, evolved.\n\nThat single closing paragraph of Darwin's book teaches a habit useful far beyond biology. Whenever a system appears chaotic from a distance, slow down and map the relationships sustaining it. Nothing flourishes wholly alone; every living thread depends upon neighbors seen and unseen.\n\nTo read the tangled bank carefully is to learn how science and reverence reinforce each other. Precision does not drain the landscape of beauty; it sharpens our eyes until an ordinary afternoon walk becomes a living library.",
  },
  {
    id: "faraday-candle",
    title: "The Chemical History of a Candle",
    author: "Michael Faraday",
    year: "1861",
    collection: "Science & Curiosity",
    origin: "London, England",
    theme: "Experimental curiosity and first principles",
    difficulty: "Accessible",
    tags: ["faraday", "chemistry", "experiment", "physics", "curiosity"],
    suggestedQuestion:
      "Why does Faraday insist that studying a single candle flame introduces nearly every fundamental law of nature?",
    relatedIds: ["origin-species", "sadhana"],
    text: "There is not a law under which any part of this universe is governed which does not come into play and is not touched upon in the burning of a candle. There is no better, there is no more open door by which you can enter into the study of natural philosophy than by considering the physical phenomena of a candle flame.\n\nBegin with a simple question: how does solid wax climb upward to feed a light several inches above the dish? Watch the little cup formed at the top of the candle. Heat melts the solid into a clear liquid, and the rim stays cooler in the moving air, holding that liquid like a miniature basin. Inside the braided wick, countless narrow spaces pull the melted fuel upward by capillary attraction—the very same gentle force that draws ink into blotting paper or sap into tall trees.\n\nLook even closer at the flame itself. It is not a uniform cone of fire. At the center, directly above the wick, sits a dark hollow filled with unburned vaporized fuel. Only where that vapor meets the surrounding air does combustion release bright heat and light. The hot rising gases create a steady draft, drawing fresh air inward from below and sculpting the teardrop silhouette that points upward against gravity.\n\nFaraday delighted in showing young listeners that real scientific thinking begins with noticing what everyone else takes for granted. You need not wait for an expensive laboratory to test an idea. Hold a small glass tube into the dark inner cone of the flame and watch vapor stream out the far end, ready to light on contact with a match. Suddenly an invisible process becomes unmistakable.\n\nEvery great lecture he delivered shared this generous conviction: clarity honors the listener. By refusing jargon until the eye has seen the phenomenon directly, Faraday invited beginners to trust their own senses and to test claims honestly instead of memorizing empty labels.\n\nThat habit of careful looking transforms ordinary life. Whether examining a wax flame, a kettle of steam, or a drop of rain clinging to glass, patient curiosity turns familiar objects into teachers. Wonder does not end when an explanation arrives; every answered question opens three brighter doors ahead.",
  },
];

export const sampleChapters: SampleChapter[] = sampleChapterSeeds.map(
  (seed) => {
    const wordCount = countWords(seed.text);
    return {
      ...seed,
      wordCount,
      readingTimeMinutes: Math.max(1, Math.round(wordCount / 200)),
    };
  },
);
