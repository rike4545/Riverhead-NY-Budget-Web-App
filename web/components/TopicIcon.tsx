import { BookOpenText, CircleHelp, Gavel, HandCoins, MapPinned, PiggyBank, Receipt, Users, Vote, type LucideIcon, type LucideProps } from 'lucide-react'
import type { TopicKey } from '../lib/site-menu'

// One icon for each of the menu's nine topics, the same one everywhere the
// topic is named: the menu, the home page, a page's header and its last list.
const ICONS: Record<TopicKey, LucideIcon> = {
  taxes: Receipt,
  budget: BookOpenText,
  finances: PiggyBank,
  spending: HandCoins,
  pay: Users,
  board: Gavel,
  land: MapPinned,
  elections: Vote,
  help: CircleHelp,
}

export default function TopicIcon({ topic, ...props }: { topic: TopicKey } & LucideProps) {
  const Icon = ICONS[topic]
  return <Icon aria-hidden="true" size={18} strokeWidth={2} {...props} />
}
