import type { EmployeeId, Wishlist, WishlistItem } from '../types'
import { employees } from './employees'
import { createRandom, seededShuffle } from '../lib/random'

type GiftIdea = Omit<WishlistItem, 'id'>

/** Sample gift ideas used to compose mock wishlists. */
const giftIdeas: GiftIdea[] = [
  {
    name: 'A cosy mystery novel',
    description: 'Something with a twisty plot and a fireplace on the cover. Snowed-in country house energy.',
    category: 'book',
    price: { min: 350, max: 600 },
    notes: 'I’ve read most of the classics — a modern one would be a lovely surprise.',
  },
  {
    name: 'Hand-thrown ceramic mug',
    description: 'A chunky, slightly imperfect mug for slow Sunday mornings.',
    category: 'mug',
    price: { min: 500, max: 900 },
    notes: 'Earthy colours, and big enough for a proper cup.',
  },
  {
    name: 'Winter forest candle',
    description: 'Pine, cedar and a whisper of woodsmoke. Something that smells like a mountain cabin.',
    category: 'candle',
    price: { min: 400, max: 800 },
    notes: 'Nothing too sweet, please.',
  },
  {
    name: 'A small desk plant',
    description: 'Low-maintenance greenery to keep me company — a pothos or a snake plant would be perfect.',
    category: 'plant',
    price: { min: 300, max: 700 },
    notes: 'I forget to water things. Choose a forgiving one.',
  },
  {
    name: 'Wooden kalimba',
    description: 'A little thumb piano so I can finally learn a carol or two.',
    category: 'music',
    price: { min: 900, max: 1500 },
  },
  {
    name: 'Soft knitted scarf',
    description: 'Warm, long enough to wrap twice, in deep green or burgundy.',
    category: 'scarf',
    price: { min: 900, max: 1500 },
    notes: 'Not itchy wool, please.',
  },
  {
    name: 'Dot-grid notebook & a good pen',
    description: 'A hardbound notebook for sketches, lists and big ideas.',
    category: 'stationery',
    price: { min: 500, max: 1000 },
    notes: 'A5 size with cream pages, if you can find it.',
  },
  {
    name: 'Artisan dark chocolate',
    description: 'Sea salt, orange peel, chilli — anything a little adventurous.',
    category: 'sweets',
    price: { min: 400, max: 900 },
    notes: 'No white chocolate.',
  },
  {
    name: 'A clever two-player game',
    description: 'Quick to learn and perfect for a lunchtime rematch.',
    category: 'game',
    price: { min: 800, max: 1500 },
    notes: 'I already own Codenames and Jaipur.',
  },
  {
    name: 'Single-origin coffee beans',
    description: 'A bag of beautifully roasted beans with fruity or chocolatey notes.',
    category: 'coffee',
    price: { min: 500, max: 900 },
    notes: 'Whole beans — I have a grinder.',
  },
  {
    name: 'A collection of poems',
    description: 'Short, lovely poems to read on the commute home.',
    category: 'book',
    price: { min: 300, max: 700 },
    notes: 'Mary Oliver, Rumi, or a new voice you love.',
  },
  {
    name: 'Herbal tea tin',
    description: 'Calming blends for slow afternoons — chamomile, tulsi, anything soothing.',
    category: 'mug',
    price: { min: 350, max: 700 },
  },
  {
    name: 'Beeswax taper candles',
    description: 'A pair of honey-coloured tapers for the dinner table.',
    category: 'candle',
    price: { min: 450, max: 900 },
  },
  {
    name: 'A 1000-piece puzzle',
    description: 'Something colourful and a little bit challenging for the holidays.',
    category: 'game',
    price: { min: 600, max: 1200 },
    notes: 'Lots of detail, please — not just sky.',
  },
  {
    name: 'Homemade Christmas cookies',
    description: 'A tin of spiced biscuits. Store-bought is lovely too.',
    category: 'sweets',
    price: { max: 600 },
    notes: 'Homemade would genuinely make my week.',
  },
  {
    name: 'A regional cookbook',
    description: 'Recipes with stories — I’d love to cook something new this winter.',
    category: 'book',
    price: { min: 800, max: 1500 },
  },
  {
    name: 'Merino beanie',
    description: 'A soft, warm beanie for chilly early mornings.',
    category: 'scarf',
    price: { min: 700, max: 1200 },
    notes: 'Charcoal or forest green.',
  },
  {
    name: 'Calligraphy starter kit',
    description: 'Nibs, ink and practice sheets for a new slow hobby.',
    category: 'stationery',
    price: { min: 900, max: 1500 },
  },
  {
    name: 'Jar of wildflower honey',
    description: 'From a small farm or a local market — the more story, the better.',
    category: 'sweets',
    price: { min: 400, max: 800 },
  },
  {
    name: 'A handmade mixtape',
    description: 'Ten songs you think I should hear. Playlist, CD or cassette — your call.',
    category: 'music',
    notes: 'Costs nothing, means everything.',
  },
  {
    name: 'Indoor herb garden',
    description: 'Basil, mint and thyme for the kitchen windowsill.',
    category: 'plant',
    price: { min: 700, max: 1200 },
  },
  {
    name: 'Cold brew bottle',
    description: 'For lazy summer coffee, planned well in advance.',
    category: 'coffee',
    price: { min: 800, max: 1400 },
  },
  {
    name: 'Fountain pen',
    description: 'A fine-nib fountain pen for writing actual letters again.',
    category: 'stationery',
    price: { min: 1000, max: 1500 },
    notes: 'Blue-black ink, if possible.',
  },
  {
    name: 'Mini terrarium',
    description: 'A tiny glass world with moss and succulents.',
    category: 'plant',
    price: { min: 600, max: 1200 },
  },
]

const personalNotes = [
  'Anything thoughtful will make me smile — I’m very easy to delight.',
  'I’m trying to slow down this year, so cosy things always win.',
  'Small and meaningful beats big and shiny, every single time.',
  'I love things that are handmade or come with a little story.',
  'Coffee keeps me going and books keep me dreaming.',
  'If it smells like Christmas, I will absolutely love it.',
  'Something for my desk would brighten every Monday.',
  'Surprise me! The list below is just a gentle hint.',
]

function composeWishlist(employeeId: EmployeeId, index: number): Wishlist {
  const random = createRandom(`wishlist:${employeeId}`)
  const count = 3 + Math.floor(random() * 2)
  const ideas = seededShuffle(giftIdeas, random).slice(0, count)

  return {
    employeeId,
    note: personalNotes[index % personalNotes.length],
    items: ideas.map((idea, itemIndex) => ({ ...idea, id: `${employeeId}-gift-${itemIndex + 1}` })),
    updatedAt: '2026-12-10T10:00:00+05:30',
  }
}

export const wishlists: Record<EmployeeId, Wishlist> = Object.fromEntries(
  employees.map((employee, index) => [employee.id, composeWishlist(employee.id, index)]),
)
