import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Room, RoomStatus } from '../api/rooms'
import { Button } from './Button'
import { StatusBadge } from './StatusBadge'

const BORDER: Record<RoomStatus, string> = { available: 'room-ok', occupied: 'room-info', cleaning: 'room-warn', out_of_service: 'room-bad' }

interface Props {
  room: Pick<Room, 'roomNumber' | 'floor' | 'roomTypeName' | 'status'>
  /** Statuses the current user may switch to (see rooms.nextRoomStatuses). Empty = no menu. */
  transitions?: { status: RoomStatus; note?: string }[]
  busy?: boolean
  onChangeStatus?: (s: RoomStatus) => void
}

export function RoomCard({ room, transitions = [], busy, onChangeStatus }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div layout className={`card room ${BORDER[room.status]}`} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="n">{room.roomNumber}</span><span style={{ fontSize: 12, color: 'var(--stone)' }}>Piso {room.floor}</span>
      </div>
      <span style={{ fontSize: 13, color: '#4A463F' }}>{room.roomTypeName}</span>
      <span style={{ alignSelf: 'flex-start' }}><StatusBadge kind="room" status={room.status} /></span>
      {room.status === 'occupied' && <span style={{ fontSize: 12, color: 'var(--stone)' }}>Cambia a limpieza al hacer check-out</span>}
      {transitions.length > 0 && onChangeStatus && (
        <>
          <Button variant="secondary" small aria-expanded={open} loading={busy} onClick={() => setOpen((o) => !o)}>Cambiar estado</Button>
          <AnimatePresence>
            {open && (
              <motion.div className="menu" role="menu" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
                <span className="cap">Cambiar a</span>
                {transitions.map((t) => (
                  <Button key={t.status} role="menuitem" variant="ghost" style={{ justifyContent: 'flex-start', height: 34 }} onClick={() => { setOpen(false); onChangeStatus(t.status) }}>
                    <StatusBadge kind="room" status={t.status} />{t.note && <span style={{ fontSize: 11, color: 'var(--stone)' }}>{t.note}</span>}
                  </Button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  )
}
