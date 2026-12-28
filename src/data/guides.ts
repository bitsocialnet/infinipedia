// Infinipedia's own AI-assisted summaries. The linked sources do not publish or endorse these versions.
// `passage` is a short exact phrase in the source that supports the reading. Run `corepack yarn check:sources` after editing one.
import type { Source } from '../lib/source-text.ts';

type Reading = { heading: string; body: string; source: Source };
export type Guide = {
  slug: string;
  title: string;
  topic: 'Space' | 'Technology' | 'Science' | 'History' | 'Society';
  question: string;
  angle: string;
  lead: string;
  sides: [Reading, Reading];
};

export const guides: Guide[] = [
  {
    slug: 'pluto',
    title: 'Pluto',
    topic: 'Space',
    question: 'Is Pluto a planet?',
    angle: 'Definition',
    lead: 'Pluto is a dwarf planet under the International Astronomical Union’s classification. A proposed geophysical definition would count Pluto as a planet because of its shape and internal properties, regardless of what else shares its orbit.',
    sides: [
      {
        heading: 'A test of the orbit',
        body: 'The IAU requires a planet orbiting the Sun to dominate its orbital neighbourhood. Pluto shares the Kuiper belt with many other bodies. It fails that test even though its own gravity has made it round.',
        source: {
          label: 'IAU resolution, 2006',
          url: 'https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx',
          passage: 'has cleared the neighbourhood around its orbit',
        },
      },
      {
        heading: 'A test of the world itself',
        body: 'Runyon and colleagues propose classifying worlds by their physical properties. Move Pluto to a different orbit and it would remain the same kind of world. Their proposed definition would also count several moons.',
        source: {
          label: 'Runyon et al., 2017 (PDF)',
          url: 'https://www.hou.usra.edu/meetings/lpsc2017/pdf/1448.pdf',
          passage: 'sub-stellar mass body that has never undergone nuclear fusion',
        },
      },
    ],
  },
  {
    slug: 'llama',
    title: 'Llama (language model)',
    topic: 'Technology',
    question: 'Is Llama 3.1 open source?',
    angle: 'Definition',
    lead: 'Llama is a family of language models from Meta. Meta released Llama 3.1 as open source, pointing to access to the weights and the freedom to adapt the models. The Open Source Initiative rejects that label because the license limits some uses.',
    sides: [
      {
        heading: 'Meta calls it open source',
        body: 'A developer can download the weights, fine-tune a model and run it on their own hardware. That degree of control is central to Meta’s comparison with models offered only through a hosted service.',
        source: {
          label: 'Meta’s release announcement',
          url: 'https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/',
          passage: 'the first frontier-level open source AI model',
        },
      },
      {
        heading: 'The OSI calls that insufficient',
        body: 'The Open Source Initiative asks whether anyone may use the model for any purpose. It identifies restrictions on permitted uses and on very large services. Downloadable weights alone cannot satisfy that test.',
        source: {
          label: 'Open Source Initiative',
          url: 'https://opensource.org/blog/metas-llama-license-is-still-not-open-source',
          passage: 'the freedom to use the model for any purpose',
        },
      },
    ],
  },
  {
    slug: 'linux',
    title: 'Linux',
    topic: 'Technology',
    question: 'Is Linux a kernel or an operating system?',
    angle: 'Terminology',
    lead: 'Linux is a kernel that manages hardware and system resources. The same name commonly refers to a family of operating systems built around it. The GNU Project uses GNU/Linux for systems that combine Linux with the GNU operating system.',
    sides: [
      {
        heading: 'Name the component',
        body: 'The GNU Project separates the kernel from the tools and libraries people use with it. Calling a GNU-based system GNU/Linux gives credit to the work that went into both parts.',
        source: {
          label: 'GNU Project',
          url: 'https://gcc.gnu.org/onlinedocs/gcc/GNU-Project.html',
          passage: 'they are more accurately called GNU/Linux systems',
        },
      },
      {
        heading: 'Name the family',
        body: 'Red Hat uses Linux for a whole family of operating systems. In that usage the kernel is the common component, while the rest of the software varies by distribution.',
        source: {
          label: 'Red Hat',
          url: 'https://www.redhat.com/en/topics/linux/what-is-linux',
          passage: 'Every Linux-based OS includes the Linux kernel',
        },
      },
    ],
  },
  {
    slug: 'internet',
    title: 'History of the internet',
    topic: 'Technology',
    question: 'When did the internet begin?',
    angle: 'Milestone',
    lead: 'The internet grew out of several networks. Two often-cited beginnings are the first message between ARPANET computers in 1969 and the adoption of TCP/IP across ARPANET in 1983. The first connected two hosts. The second helped different networks communicate.',
    sides: [
      {
        heading: '1969 · Two computers talk',
        body: 'On 29 October a UCLA programmer began typing “login” to a machine at Stanford Research Institute. The connection failed after “lo”. That brief exchange demonstrated the first ARPANET host-to-host link.',
        source: {
          label: 'UCLA’s account of the first message',
          url: 'https://www.lk.cs.ucla.edu/internet_first_words.html',
          passage: 'the first message ever sent over the ARPANET',
        },
      },
      {
        heading: '1983 · Networks talk',
        body: 'On 1 January ARPANET hosts switched to TCP/IP. If the defining feature is a network of networks with a common protocol, the switch is a more useful milestone.',
        source: {
          label: 'Internet Society',
          url: 'https://www.internetsociety.org/internet/history-internet/brief-history-internet/',
          passage: 'transition of the ARPANET host protocol from NCP to TCP/IP',
        },
      },
    ],
  },
  {
    slug: 'kilobyte',
    title: 'Kilobyte',
    topic: 'Technology',
    question: 'How many bytes are in a kilobyte?',
    angle: 'Units',
    lead: 'A kilobyte (kB) is 1,000 bytes in standard decimal notation. Computing has a long tradition of using the same word for 1,024 bytes. The unit kibibyte (KiB) gives that binary quantity its own name.',
    sides: [
      {
        heading: '1,024 in older usage',
        body: 'Ten binary digits can select 1,024 locations. For engineers working with powers of two, using the familiar prefix kilo for a nearby number was convenient. The convention persisted in memory specifications.',
        source: {
          label: 'NIST on binary prefixes',
          url: 'https://physics.nist.gov/cuu/Units/binary.html',
          passage: 'started using the SI prefix "kilo" to mean 1024',
        },
      },
      {
        heading: '1,000 in standard notation',
        body: 'The IEC distinguishes kB from KiB. This resolves a real ambiguity when a disk capacity and an operating system’s reported size use different conventions. A million bytes and a mebibyte differ by 48,576 bytes.',
        source: {
          label: 'International Electrotechnical Commission',
          url: 'https://styleguide.iec.ch/?docs=iec%2Ftypographic%2Funits-and-symbols',
          passage: 'kibibyte (1024)',
        },
      },
    ],
  },
  {
    slug: 'edge-of-space',
    title: 'Kármán line',
    topic: 'Space',
    question: 'Where does space begin?',
    angle: 'Convention',
    lead: 'The Kármán line is a conventional boundary between Earth’s atmosphere and outer space. The international air sports federation uses 100 km above sea level. The US Federal Aviation Administration has recognized commercial spaceflight participants who exceeded 50 miles, about 80 km.',
    sides: [
      {
        heading: '100 kilometres',
        body: 'The Fédération Aéronautique Internationale uses a round metric boundary for record keeping. A flight reaching 90 km falls short under that convention. The atmosphere thins gradually across the line.',
        source: {
          label: 'Space.com on the Kármán line',
          url: 'https://www.space.com/karman-line-where-does-space-begin',
          passage: 'space starts a little higher, at 62 miles',
        },
      },
      {
        heading: '50 statute miles',
        body: 'The same 90 km flight exceeds the altitude threshold on the FAA’s commercial human spaceflight recognition list. A criterion for recognizing passengers need not settle a physical boundary.',
        source: {
          label: 'FAA recognition list',
          url: 'https://www.faa.gov/space/human_spaceflight/recognition',
          passage: 'exceeding 50 statute miles above the surface of the Earth',
        },
      },
    ],
  },
  {
    slug: 'hubble',
    title: "Hubble's law",
    topic: 'Space',
    question: 'How fast is the universe expanding?',
    angle: 'Unresolved measurement',
    lead: 'Hubble’s law relates a galaxy’s distance to its recession speed. Two ways of estimating the present expansion rate have produced different answers, roughly 67 and 73 kilometres per second per megaparsec. Astronomers call the discrepancy the Hubble tension.',
    sides: [
      {
        heading: 'Infer the rate from the early universe',
        body: 'Planck mapped tiny variations in the cosmic microwave background. A model of how the universe evolved turns those observations into a prediction for today’s expansion rate near 67.',
        source: {
          label: 'ESA on Planck’s estimate',
          url: 'https://www.esa.int/articles/about-us/directorates/science/planck/from-an-almost-perfect-universe-to-the-best-of-both-worlds',
          passage: 'this method gives a lower value of 67.4',
        },
      },
      {
        heading: 'Measure distances to nearby galaxies',
        body: 'Astronomers use stars with known brightness patterns to calibrate supernova distances. Comparing those distances with recession speeds has yielded values between about 70 and 76. The size and origin of the difference remain under study.',
        source: {
          label: 'NASA on the distance ladder',
          url: 'https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-constant-and-tension/',
          passage: 'of around 70-76 kilometers per second per megaparsec',
        },
      },
    ],
  },
  {
    slug: 'mountain',
    title: 'Mount Everest',
    topic: 'Science',
    question: 'Is Everest the tallest mountain?',
    angle: 'Measurement',
    lead: 'Mount Everest has the highest summit above mean sea level. Mauna Kea rises farther from its base on the ocean floor, and the summit of Chimborazo lies farther from Earth’s centre. Each record starts the ruler in a different place.',
    sides: [
      {
        heading: 'Above sea level',
        body: 'Use the same reference surface for every summit and Everest comes first. Measure outwards from the centre of the planet instead and Earth’s equatorial bulge gives Chimborazo the advantage.',
        source: {
          label: 'NOAA’s comparison',
          url: 'https://oceanservice.noaa.gov/facts/highestpoint.html',
          passage: "The top of Mount Chimborazo is farther from the Earth's center",
        },
      },
      {
        heading: 'From base to peak',
        body: 'Most of Mauna Kea lies underwater. Include its submerged slopes and the volcano rises more than ten kilometres from the seafloor, making it taller by this measure.',
        source: {
          label: 'US Geological Survey',
          url: 'https://www.usgs.gov/faqs/how-big-are-hawaiian-volcanoes',
          passage: 'below sea level to meet the deep ocean floor',
        },
      },
    ],
  },
  {
    slug: 'dinosaurs',
    title: 'Cretaceous–Paleogene extinction event',
    topic: 'Science',
    question: 'Did volcanoes help wipe out the dinosaurs?',
    angle: 'Causal evidence',
    lead: 'The end-Cretaceous extinction about 66 million years ago killed the non-avian dinosaurs. Evidence points to the Chicxulub impact as the immediate trigger. Researchers still debate how much earlier volcanic activity stressed the ecosystems it struck.',
    sides: [
      {
        heading: 'The timing points to the impact',
        body: 'A team led by Pincelli Hull compared temperature records with models of volcanic emissions. Their reconstruction places the major warming before the extinction and links the abrupt die-off to the impact.',
        source: {
          label: 'Hull and colleagues, Yale',
          url: 'https://news.yale.edu/2020/01/16/death-dinosaurs-it-was-all-about-asteroid-not-volcanoes',
          passage: 'most of the gas release happened well before the asteroid impact',
        },
      },
      {
        heading: 'Volcanic winters may have mattered',
        body: 'Sulfur in Deccan lava samples suggests eruptions could have produced repeated cold spells before the impact. That would change the condition of the ecosystems the asteroid hit. It does not establish that eruptions alone caused the extinction.',
        source: {
          label: 'Science Advances, 2023',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10550224/',
          passage: 'Recurring volcanic winters during the latest Cretaceous',
        },
      },
    ],
  },
  {
    slug: 'anthropocene',
    title: 'Anthropocene',
    topic: 'Science',
    question: 'Are we living in the Anthropocene?',
    angle: 'Formal status',
    lead: 'The Anthropocene is a widely used name for the period of pronounced human influence on Earth. A proposal to make it a formal geological epoch beginning in 1952 was rejected in 2024. On the official geological time scale we still live in the Holocene.',
    sides: [
      {
        heading: 'A proposed boundary in 1952',
        body: 'The Anthropocene Working Group identified a sharp rise in plutonium preserved in sediments at Crawford Lake in Canada. It proposed using that signal to mark the start of a new epoch.',
        source: {
          label: 'Working group proposal',
          url: 'https://quaternary.stratigraphy.org/working-groups/anthropocene',
          passage: 'marking a sharp upturn in plutonium levels',
        },
      },
      {
        heading: 'A useful term outside the time scale',
        body: 'The geological bodies responsible for the formal time scale upheld the rejection of the proposal. Their decision concerned a particular boundary and rank. Scientists can still use the word to discuss human impacts.',
        source: {
          label: 'International Commission on Stratigraphy',
          url: 'https://stratigraphy.org/news/152',
          passage: 'its rejection as a formal unit of the Geologic Time Scale',
        },
      },
    ],
  },
  {
    slug: 'oxygen',
    title: 'Oxygen',
    topic: 'Science',
    question: 'Who discovered oxygen?',
    angle: 'Priority',
    lead: 'Oxygen is a chemical element whose discovery is shared across several experiments. Carl Wilhelm Scheele obtained the gas before Joseph Priestley, Priestley published first, and Antoine Lavoisier gave it a new role in the explanation of combustion.',
    sides: [
      {
        heading: 'First to obtain it',
        body: 'Scheele produced oxygen in the early 1770s. His account reached print in 1777. A chronology based on experiments therefore gives a different answer from a bibliography arranged by publication date.',
        source: {
          label: 'Royal Society of Chemistry',
          url: 'https://periodic-table.rsc.org/element/8/Oxygen',
          passage: 'had produced oxygen in June 1771',
        },
      },
      {
        heading: 'First to report it',
        body: 'Priestley isolated the gas independently in 1774 and made his findings public before Scheele. He interpreted the gas within the prevailing theory of burning. Lavoisier later challenged that interpretation.',
        source: {
          label: 'Science History Institute',
          url: 'https://www.sciencehistory.org/education/scientific-biographies/joseph-priestley/',
          passage: 'isolated the gas we now call',
        },
      },
    ],
  },
  {
    slug: 'printing',
    title: 'Movable type',
    topic: 'History',
    question: 'Did Gutenberg invent movable type?',
    angle: 'Scope',
    lead: 'Movable type uses separate, reusable characters to print text. Metal movable type was in use in Korea decades before Gutenberg printed his Bible in Europe. The distinction matters when a history of European printing is told as a global history.',
    sides: [
      {
        heading: 'The earlier surviving book',
        body: 'The Korean Buddhist work Jikji was printed with movable metal type at Cheongju in 1377. A surviving copy establishes that the technique was in use by then, even if earlier experiments left no surviving book.',
        source: {
          label: 'Library of Congress on Jikji',
          url: 'https://blogs.loc.gov/preservation/2023/05/jikji-gutenberg/',
          passage: 'the oldest surviving book printed from moveable metal type',
        },
      },
      {
        heading: 'A European landmark',
        body: 'Gutenberg’s workshop in Mainz probably completed its Bible in 1455. Its place in the history of printing in Western Europe is distinct from the question of where metal type was used first.',
        source: {
          label: 'Library of Congress on Gutenberg',
          url: 'https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html',
          passage: 'the first great book printed in Western Europe',
        },
      },
    ],
  },
  {
    slug: 'university',
    title: 'List of oldest universities in continuous operation',
    topic: 'History',
    question: 'Which is the oldest university?',
    angle: 'Definition',
    lead: 'Lists of the oldest universities depend on what counts as a university and what constitutes continuity. Al-Qarawiyyin in Fez traces its history to 859. Bologna conventionally dates its foundation as a European university to 1088.',
    sides: [
      {
        heading: 'Continuity of teaching',
        body: 'Guinness identifies the institution in Fez as the oldest continuously operating educational institution. On that test a change in an institution’s organization need not restart the clock.',
        source: {
          label: 'Guinness World Records',
          url: 'https://www.guinnessworldrecords.com/world-records/oldest-university',
          passage: 'The oldest existing and continually operating educational institution',
        },
      },
      {
        heading: 'The university as an institution',
        body: 'Bologna traces its origins to a medieval community of scholars and students. It describes 1088 as a conventional date. Looking for that particular institutional tradition narrows the field considerably.',
        source: {
          label: 'University of Bologna',
          url: 'https://www.unibo.it/en/university/who-we-are/our-history/nine-centuries-of-history',
          passage: 'conventionally referred to as the year in which the Studium',
        },
      },
    ],
  },
  {
    slug: 'industrial-wages',
    title: 'Industrial Revolution',
    topic: 'History',
    question: 'Did industrialization make British workers richer?',
    angle: 'Economic evidence',
    lead: 'The Industrial Revolution raised output in Britain, but historians disagree about how quickly workers shared the gains. Estimates depend on the years studied, the occupations included and the prices used to turn money wages into purchasing power.',
    sides: [
      {
        heading: 'A substantial rise over the long run',
        body: 'Peter Lindert and Jeffrey Williamson reconstructed wages for a range of occupations. Their estimates show substantial gains by the middle of the nineteenth century. Much of the increase comes late in the period.',
        source: {
          label: 'Clark Nardinelli on the wage debate',
          url: 'https://www.econlib.org/library/Enc/IndustrialRevolutionandtheStandardofLiving.html',
          passage: 'real wages grew slowly between 1781 and 1819',
        },
      },
      {
        heading: 'A long wait for the gains',
        body: 'Robert Allen describes an early period in which output per worker rose much faster than real wages. The finding helps explain why an expanding economy could coexist with stagnant purchasing power for a generation.',
        source: {
          label: 'Robert Allen, Engels’ pause (PDF)',
          url: 'https://www.nuff.ox.ac.uk/Users/Allen/engelspause.pdf',
          passage: 'the real wage stagnated while output per worker expanded',
        },
      },
    ],
  },
  {
    slug: 'rome',
    title: 'Roman Empire',
    topic: 'History',
    question: 'When did the Roman Empire fall?',
    angle: 'Scope',
    lead: 'The Roman Empire lost its western imperial court in the fifth century. The conventional date for the fall of the West is 476. The eastern Roman state, often called the Byzantine Empire, survived until Constantinople fell in 1453.',
    sides: [
      {
        heading: '476 · The western court',
        body: 'Odoacer deposed Romulus Augustulus in Italy. That event is a convenient marker for the end of western imperial rule, even though Roman institutions and customs persisted.',
        source: {
          label: 'History on the western emperor',
          url: 'https://www.history.com/this-day-in-history/september-4/western-roman-empire-falls',
          passage: 'the last emperor of the Western Roman Empire, is deposed by Odoacer',
        },
      },
      {
        heading: '1453 · Constantinople',
        body: 'The empire centred on Constantinople continued to claim Roman identity. Count that eastern state and the story extends nearly another thousand years, to the Ottoman conquest of its capital.',
        source: {
          label: 'Koç University Library on the Byzantine Empire',
          url: 'https://libguides.ku.edu.tr/history/Byzantineempire',
          passage: 'its demise at the hands of the Ottomans in 1453',
        },
      },
    ],
  },
  {
    slug: 'millennium',
    title: '3rd millennium',
    topic: 'History',
    question: 'Did the new millennium start in 2000 or 2001?',
    angle: 'Calendar convention',
    lead: 'The third millennium of the Common Era began on 1 January 2001. Many people celebrated a year earlier when the visible year number rolled from 1999 to 2000. Counting elapsed millennia and grouping years by their first digit give different boundaries.',
    sides: [
      {
        heading: '2000 · The digits roll over',
        body: 'From 2000 to 2999 the year number starts with a two. Celebrating that change groups years in the same way we group the 1990s. The transition was immediately visible on a calendar.',
        source: {
          label: 'Timeanddate on the celebrations',
          url: 'https://www.timeanddate.com/counters/mil2000.html',
          passage: 'humankind celebrated the beginning of the new millennium',
        },
      },
      {
        heading: '2001 · Two thousand years completed',
        body: 'The traditional calendar goes from 1 BC to AD 1 without a year zero. The first thousand years end with 1000 and the second with 2000. That puts the next beginning in 2001.',
        source: {
          label: 'US Naval Observatory',
          url: 'https://aa.usno.navy.mil/faq/millennium',
          passage: 'the 21st century began on 1 January 2001',
        },
      },
    ],
  },
  {
    slug: 'tomato',
    title: 'Tomato',
    topic: 'Society',
    question: 'Is a tomato a fruit or a vegetable?',
    angle: 'Classification',
    lead: 'A tomato is the fruit of the tomato plant. Cooks commonly treat it as a vegetable. In 1893 the US Supreme Court had to decide which usage mattered for a tariff and chose the everyday culinary sense.',
    sides: [
      {
        heading: 'The plant produces a fruit',
        body: 'Botanists classify the part that develops from a flower and contains seeds as a fruit. The tomato fits that description regardless of how it is served.',
        source: {
          label: 'Iowa State University Extension',
          url: 'https://yardandgarden.extension.iastate.edu/faq/tomato-fruit-or-vegetable',
          passage: 'it developed from a flower and has seeds inside it',
        },
      },
      {
        heading: 'The court chose a vegetable',
        body: 'In Nix v. Hedden the Court considered how people used the words at the table. It classified tomatoes as vegetables under the tariff law then at issue. The ruling left the botanical category intact.',
        source: {
          label: 'Nix v. Hedden, 1893 (PDF)',
          url: 'https://tile.loc.gov/storage-services/service/ll/usrep/usrep149/usrep149304/usrep149304.pdf',
          passage: 'all these are vegetables, which are grown in kitchen gardens',
        },
      },
    ],
  },
  {
    slug: 'recession',
    title: 'Recession',
    topic: 'Society',
    question: 'Do two shrinking quarters make a recession?',
    angle: 'Definition',
    lead: 'A recession is a downturn in economic activity. Two consecutive quarters of falling real GDP are a common shorthand. The US committee that dates business cycles also considers the scale, spread and duration of a decline.',
    sides: [
      {
        heading: 'A rule that can be checked quickly',
        body: 'The UK Office for National Statistics discusses two successive quarterly falls in output as a rule of thumb. The test is easy to explain and repeat, though revisions to GDP can change the result.',
        source: {
          label: 'Office for National Statistics',
          url: 'https://www.ons.gov.uk/economy/grossdomesticproductgdp/methodologies/communicatingtheukeconomiccycle',
          passage: 'This simple rule-of-thumb of two consecutive quarters',
        },
      },
      {
        heading: 'A judgement across several indicators',
        body: 'The US National Bureau of Economic Research examines evidence such as employment, income and spending. A very deep, widespread drop can qualify even if it ends quickly.',
        source: {
          label: 'NBER business cycle committee',
          url: 'https://www.nber.org/research/business-cycle-dating/business-cycle-dating-procedure-frequently-asked-questions',
          passage: 'a significant decline in economic activity that is spread across the economy',
        },
      },
    ],
  },
  {
    slug: 'serial-comma',
    title: 'Serial comma',
    topic: 'Society',
    question: 'Does a list need the Oxford comma?',
    angle: 'House style',
    lead: 'The serial comma comes before the final conjunction in a list of three or more items. Some editors use it routinely. Others reserve it for lists where readers could otherwise misinterpret the grouping.',
    sides: [
      {
        heading: '“Tea, coffee, and water”',
        body: 'The Chicago Manual of Style recommends the serial comma as the default. The punctuation signals the same separation between the final two items as it does between the first two.',
        source: {
          label: 'Chicago Manual of Style',
          url: 'https://cmosshoptalk.com/2016/01/28/chicago-style-workout-1series-and-the-serial-comma/',
          passage: 'a comma should appear before the conjunction',
        },
      },
      {
        heading: '“Tea, coffee and water”',
        body: 'Associated Press style usually omits the comma in a simple list. It calls for one where the meaning would be unclear without it. That qualification is often lost in arguments about a supposed ban.',
        source: {
          label: 'Associated Press Stylebook',
          url: 'https://www.apstylebook.com/blog_posts/24',
          passage: 'if omitting it could make the meaning unclear',
        },
      },
    ],
  },
  {
    slug: 'shakespeare',
    title: 'Shakespeare authorship question',
    topic: 'Society',
    question: 'Did Shakespeare write Shakespeare?',
    angle: 'Consensus and dissent',
    lead: 'The Shakespeare authorship question concerns claims that another writer used Shakespeare’s name. The scholarly consensus identifies William Shakespeare of Stratford as the author of the works attributed to him, including plays written in collaboration. The case for Edward de Vere remains a minority theory.',
    sides: [
      {
        heading: 'Contemporary attribution',
        body: 'The case for Shakespeare of Stratford draws on the testimony of people who knew him, publications bearing his name and records of his work in the theatre. These are direct historical links between a person and the works.',
        source: {
          label: 'Shakespeare Birthplace Trust',
          url: 'https://www.shakespeare.org.uk/explore-shakespeare/podcasts/60-minutes-shakespeare/historical-evidence-authorship-question/',
          passage: 'The evidence for William Shakespeare of Stratford-upon-Avon is not circumstantial',
        },
      },
      {
        heading: 'The Oxfordian argument',
        body: 'Supporters of Edward de Vere point to his education, court experience and literary connections as a fit for the plays. These are biographical parallels. They do not establish that he wrote works published under Shakespeare’s name.',
        source: {
          label: 'Shakespeare Oxford Fellowship, an advocacy group',
          url: 'https://shakespeareoxfordfellowship.org/discover-shakespeare/',
          passage: 'The author Shakespeare was deeply familiar with law',
        },
      },
    ],
  },
];

export const guideForTitle = (title: string) => guides.find((guide) => guide.title.toLowerCase() === title.toLowerCase());
