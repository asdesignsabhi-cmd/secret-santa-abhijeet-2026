import type { ChristmasMessage, PostcardStamp } from '../types'

/** Notes from the village's own residents — shown unless organisers post real ones. */
export const christmasMessages: ChristmasMessage[] = [
  {
    id: 'msg-lamplighter',
    from: 'The Lamplighter',
    department: 'Celebration Square',
    message:
      'I’ve lit every lamp on the square tonight — one for each of you. Walk slowly; the snow is softer than it looks.',
    stamp: 'star',
  },
  {
    id: 'msg-baker',
    from: 'The Baker',
    department: 'The Christmas Bakery',
    message:
      'There are cinnamon swirls cooling by the window. Take one for yourself, and one for whoever you’re surprising.',
    stamp: 'bauble',
  },
  {
    id: 'msg-postmaster',
    from: 'The Postmaster',
    department: 'The Christmas Post Office',
    message:
      'Every snowflake in this village finds its way to exactly the right person. I simply stamp them, and smile.',
    stamp: 'tree',
  },
  {
    id: 'msg-snowflake-keeper',
    from: 'The Snowflake Keeper',
    department: 'The Snowflake Chamber',
    message:
      'No two snowflakes are alike — and neither are the people you work beside. That’s rather the point, isn’t it?',
    stamp: 'snowflake',
  },
  {
    id: 'msg-toymaker',
    from: 'The Toymaker',
    department: 'The Gift Workshop',
    message:
      'The best gifts aren’t the biggest. They’re the ones that quietly say, “I was listening.”',
    stamp: 'bauble',
  },
  {
    id: 'msg-clockkeeper',
    from: 'The Clockkeeper',
    department: 'The Clock Tower',
    message:
      'The big clock says there’s still time — time to make someone’s Christmas, in the smallest and kindest of ways.',
    stamp: 'star',
  },
]

const stamps: PostcardStamp[] = ['tree', 'star', 'snowflake', 'bauble']

/** Organisers can post their own notes as `{ "messages": [{ "from", "message", "department"? }] }`. */
export function messagesFromConfig(config: unknown): ChristmasMessage[] | null {
  const list = (config as { messages?: unknown } | null)?.messages
  if (!Array.isArray(list)) return null
  const messages = list
    .filter((item) => typeof item?.from === 'string' && typeof item?.message === 'string' && item.message.trim())
    .map((item, index) => ({
      id: `config-msg-${index}`,
      from: String(item.from).trim(),
      department: typeof item.department === 'string' ? item.department.trim() : '',
      message: String(item.message).trim(),
      stamp: stamps.includes(item.stamp) ? (item.stamp as PostcardStamp) : stamps[index % stamps.length],
    }))
  return messages.length ? messages : null
}
