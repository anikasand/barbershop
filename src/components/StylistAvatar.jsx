import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export default function StylistAvatar({ stylist, className }) {
  if (!stylist) return null
  const initials = stylist.name
    .split(' ')
    .map((p) => p[0])
    .join('')
  return (
    <Avatar className={cn('size-8', className)}>
      <AvatarImage src={stylist.photo} alt={stylist.name} className="object-cover" />
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}

export function AvatarStack({ stylists, className, size = 'size-6' }) {
  return (
    <div className={cn('flex -space-x-2', className)}>
      {stylists.map((s) => (
        <StylistAvatar key={s.id} stylist={s} className={cn(size, 'ring-2 ring-background')} />
      ))}
    </div>
  )
}
