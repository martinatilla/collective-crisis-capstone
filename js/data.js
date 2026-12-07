/*
 * Structured content for the site. Prose lives in index.html; data lives here.
 * This file is plain JS (not JSON) so the site still works from file://.
 *
 * MEMES: every slot renders an original stand-in until you swap in real media:
 *   render: 'standin' | 'image' | 'video'
 *   src:    path to your file in media/ (e.g. 'media/feed-1.webp'), or null for the stand-in
 *   credit, license, sourceUrl: required for any real media (they appear in Media credits)
 *   draft:  true = caption drafted by Claude for Martin to rewrite
 * See MEDIA.md for size limits and formats.
 */
window.SITE_DATA = {

  memes: [
    /* ---- Day 1 · Rate the Feed ----
       Real memes (render: 'image') need credit, license and sourceUrl filled in.
       Ratings are saved by meme id, so keep ids stable once the site is live. */
    { id: 'feed-concerns', section: 'rate-the-feed', topic: 'covid', creature: 'none',
      creditLabel: '"The coronavirus / me / my concerns and control"',
      handle: '@stuck_at_home',
      alt: 'Cartoon meme: a pink blob labelled "the coronavirus" holds back a nervous, smiling figure labelled "me", who reaches toward a yellow ball labelled "my concerns and control".',
      render: 'image', src: 'media/feed-concerns.webp', width: 1764, height: 1179,
      credit: null, license: null, sourceUrl: null },

    /* Two of the memes Akram et al. (2021) used in their study (Figure 1, panels B and D). */
    { id: 'feed-akram-coughing', section: 'rate-the-feed', topic: 'covid', creature: 'none', study: 'akram2021',
      creditLabel: '"Laughing at corona memes turns into coughing"',
      handle: '@corona_meme_feed',
      alt: 'Meme captioned "When you are laughing at all the corona memes but the laughing suddenly turns into coughing", above two photos of a weathered panda statue, the second a close-up of its wide-eyed, alarmed face.',
      render: 'image', src: 'media/feed-akram-coughing.webp', width: 476, height: 514,
      credit: 'Creator unknown; one of the study memes shown in Akram et al. (2021), Figure 1 (image source: Snappygoat)', license: 'Public Domain Mark 1.0 / CC0 1.0 (as stated in the paper)', sourceUrl: 'https://www.nature.com/articles/s41598-021-00857-8/figures/1' },

    { id: 'feed-akram-pandemic', section: 'rate-the-feed', topic: 'covid', creature: 'human', study: 'akram2021',
      creditLabel: '"Me during pandemic"',
      handle: '@corona_meme_feed',
      alt: 'Cartoon meme captioned "Me during pandemic": a man sprays an aerosol can into the face of a small child who reaches toward him, keeping the child at arm\'s length.',
      render: 'image', src: 'media/feed-akram-pandemic.webp', width: 540, height: 603,
      credit: 'Creator unknown; one of the study memes shown in Akram et al. (2021), Figure 1 (image source: Snappygoat)', license: 'Public Domain Mark 1.0 / CC0 1.0 (as stated in the paper)', sourceUrl: 'https://www.nature.com/articles/s41598-021-00857-8/figures/1' },

    { id: 'feed-mute', section: 'rate-the-feed', topic: 'covid', creature: 'human', draft: true,
      top: 'When you finally make your big point in the meeting',
      bottom: '…and someone says "you\'re on mute"',
      handle: '@wfh_survivor', art: '🎙️', bg: 'mute',
      alt: 'Meme: a person half hidden behind a laptop next to a coffee press. Captions: "When you finally make your big point in the meeting" and "…and someone says you\'re on mute".',
      render: 'image', src: 'media/feed-mute.jpg', width: 1000, height: 666, credit: 'Photo: Microbiz Mag (captions added)', license: 'CC BY 2.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Working_from_home_with_a_laptop_and_coffee.jpg', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' },

    { id: 'feed-flight', section: 'rate-the-feed', topic: 'covid', creature: 'human',
      creditLabel: '"Someone coughs on my $8 flight to Italy"',
      handle: '@window_seat_worrier',
      alt: 'Meme captioned "me after hearing someone cough on my $8 round trip flight to italy", above a photo of a young man peeking nervously over an airplane seat.',
      render: 'image', src: 'media/feed-flight.jpg', width: 820, height: 547,
      credit: null, license: null, sourceUrl: null },

    { id: 'feed-blursday', section: 'rate-the-feed', topic: 'covid', creature: 'none', draft: true,
      top: 'What day is it?',
      bottom: 'It\'s Blursday. It\'s always Blursday.',
      handle: '@calendar_is_a_suggestion', art: '📅', bg: 'blur',
      alt: 'Meme: a wall calendar with one date circled in red. Captions: "What day is it?" and "It\'s Blursday. It\'s always Blursday."',
      render: 'image', src: 'media/feed-blursday.jpg', width: 1000, height: 750, credit: 'Photo: Claudio Elias (captions added)', license: 'Public domain', sourceUrl: 'https://commons.wikimedia.org/wiki/File:WallCalendar.jpg' },

    { id: 'feed-dad', section: 'rate-the-feed', topic: 'covid', creature: 'human', draft: true,
      top: 'Dad, 40 minutes into joining his first video call',
      bottom: '"It\'s fine. I\'ll just phone everyone."',
      handle: '@dad_has_joined', art: '👨‍🦳', bg: 'dad',
      alt: 'Meme: an older man with white hair and a beard holds a landline phone to his ear, smiling a strained, pained smile. Captions: "Dad, 40 minutes into joining his first video call" and "It\'s fine. I\'ll just phone everyone."',
      render: 'image', src: 'media/feed-dad.jpg', width: 452, height: 678, focus: 'center 30%',
      credit: null, license: null, sourceUrl: null },

    /* ---- Day 2 · group chat video/GIF slot ---- */
    { id: 'chat-video', section: 'how-we-laughed', topic: 'covid', creature: 'none', draft: true,
      top: 'Lockdown hobby update',
      bottom: 'The sourdough starter now has a name and a bedtime',
      handle: '@crumb_and_get_it', art: '🍞', bg: 'bread',
      alt: 'Meme: a homemade sourdough loaf topped with seeds. Captions: "Lockdown hobby update" and "The sourdough starter now has a name and a bedtime".',
      render: 'image', src: 'media/chat-sourdough.jpg', width: 570, height: 760, credit: 'Photo: Gabriella Clare Marino (captions added; the captioned version is shared under the same license)', license: 'CC BY-SA 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Homemade_Sourdough_2020.jpg', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },

    /* ---- Day 4 · Face it or escape it? (A and B share one template) ---- */
    { id: 'face-A', section: 'face-it-or-escape-it', topic: 'covid', creature: 'human', draft: true,
      top: 'My lockdown plan: learn French, run daily, write a novel',
      bottom: 'Me on Day 680: rewatching the same show for the third time',
      handle: '@plans_vs_reality', art: '🛋️', bg: 'plan',
      alt: 'Meme: a woman wrapped in a blanket on the couch, remote in hand. Captions: "My lockdown plan: learn French, run daily, write a novel" and "Me on Day 680: rewatching the same show for the third time".',
      render: 'image', src: 'media/face-couch.jpg', width: 1000, height: 666, credit: 'Photo: Shixart1985 (captions added)', license: 'CC BY 2.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Woman_sitting_on_a_couch_watching_television_while_covered_with_a_blanket.jpg', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' },

    { id: 'face-B', section: 'face-it-or-escape-it', topic: 'non-covid', creature: 'human', draft: true,
      top: 'My weekend plan: hike, meal prep, call Grandma',
      bottom: 'Me on Sunday night: rewatching the same show for the third time',
      handle: '@plans_vs_reality', art: '🛋️', bg: 'plan',
      alt: 'Meme: the same photo of a woman wrapped in a blanket on the couch. Captions: "My weekend plan: hike, meal prep, call Grandma" and "Me on Sunday night: rewatching the same show for the third time".',
      render: 'image', src: 'media/face-couch.jpg', width: 1000, height: 666, credit: 'Photo: Shixart1985 (captions added)', license: 'CC BY 2.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Woman_sitting_on_a_couch_watching_television_while_covered_with_a_blanket.jpg', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' },

    { id: 'face-C', section: 'face-it-or-escape-it', topic: 'non-covid', creature: 'animal', draft: true,
      top: 'Tiny kitten, staying home',
      bottom: 'Has not left the blanket since 2020. Valid.',
      handle: '@small_and_fluffy', art: '🐱', bg: 'cute',
      alt: 'Meme: a tiny white kitten peeking out of a fluffy pink blanket. Captions: "Tiny kitten, staying home" and "Has not left the blanket since 2020. Valid."',
      render: 'image', src: 'media/face-kitten.jpg', width: 1000, height: 750, credit: 'Photo: AllNikArt (captions added)', license: 'CC0 1.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kitten_in_blanket.jpg', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },

    /* ---- Day 6 · same meme, different reader ---- */
    { id: 'split-view', section: 'why-didnt-they-laugh', topic: 'covid', creature: 'animal',
      creditLabel: '"Humans: self-quarantine / Their dogs"',
      handle: '@good_dog_updates',
      alt: 'Meme captioned "Humans: Dang I need to self-quarantine for 2 weeks. Their dogs:", above a photo of a dog with a huge, delighted grin.',
      render: 'image', src: 'media/split-dog.jpg', width: 828, height: 780,
      credit: null, license: null, sourceUrl: null }
  ],

  /* Filled in milestone 2 (What's Your Humor Style?, §6.4). */
  quiz: [],

  /* Rate the Feed scales (1–5), mirroring Akram et al. (2021).
     `main: true` scales are always shown; the others sit under "more". */
  rateScales: [
    { key: 'funny',     label: 'Funny',       lo: '😐', hi: '😂', loText: 'not funny',       hiText: 'very funny',      main: true },
    { key: 'relatable', label: 'Relatable',   lo: '🤷', hi: '🙋', loText: 'not relatable',   hiText: 'very relatable',  main: true },
    { key: 'share',     label: 'Would share', lo: '🙈', hi: '📤', loText: 'would not share', hiText: 'would definitely share', main: true },
    { key: 'negative',  label: 'Negative',    lo: '🙂', hi: '😣', loText: 'not negative',    hiText: 'very negative',   main: false },
    { key: 'offensive', label: 'Offensive',   lo: '👍', hi: '😬', loText: 'not offensive',   hiText: 'very offensive',  main: false }
  ],

  /* Akram et al. (2021) group means, used by the Day 7 results chart. Do not change.
     `key` matches rateScales. */
  akramMeans: [
    { key: 'funny', scale: 'Funny',       anxious: 3.67, control: 3.42, note: 'significant, small effect (d = 0.35)' },
    { key: 'relatable', scale: 'Relatable',   anxious: 2.71, control: 2.43, note: 'significant (d = 0.37)' },
    { key: 'share', scale: 'Would share', anxious: 2.75, control: 2.25, note: 'significant, largest gap (d = 0.66)' },
    { key: 'negative', scale: 'Negative',    anxious: 1.81, control: 1.78, note: 'no difference' },
    { key: 'offensive', scale: 'Offensive',   anxious: 1.63, control: 1.60, note: 'no difference' }
  ],

  /* APA 7 references. `id` is the in-text link target (#ref-<id>). */
  references: [
    { id: 'akram2021',
      html: 'Akram, U., Irvine, K., Allen, S. F., Stevenson, J. C., Ellis, J. G., &amp; Drabble, J. (2021). Internet memes related to the COVID-19 pandemic as a potential coping mechanism for anxiety. <i>Scientific Reports, 11</i>, Article 22305.',
      doi: 'https://doi.org/10.1038/s41598-021-00857-8' },
    { id: 'martin2003', todo: 'Martin: cite this directly, or only as "as cited in Tsukawaki & Imura, 2021"? If "as cited in", delete this entry.',
      html: 'Martin, R. A., Puhlik-Doris, P., Larsen, G., Gray, J., &amp; Weir, K. (2003). Individual differences in uses of humor and their relation to psychological well-being: Development of the Humor Styles Questionnaire. <i>Journal of Research in Personality, 37</i>(1), 48–75.',
      doi: 'https://doi.org/10.1016/S0092-6566(02)00534-2' },
    { id: 'myrick2022',
      html: 'Myrick, J. G., Nabi, R. L., &amp; Eng, N. J. (2022). Consuming memes during the COVID pandemic: Effects of memes and meme type on COVID-related stress and coping efficacy. <i>Psychology of Popular Media, 11</i>(3), 316–323.',
      doi: 'https://doi.org/10.1037/ppm0000371' },
    { id: 'tsukawaki2021',
      html: 'Tsukawaki, R., &amp; Imura, T. (2021). The relationship between self-isolation during lockdown and individuals\' depressive symptoms: Humor as a moderator. <i>Social Behavior and Personality: An International Journal, 49</i>(7), Article e10248.',
      doi: 'https://doi.org/10.2224/sbp.10248' }
  ]
};
