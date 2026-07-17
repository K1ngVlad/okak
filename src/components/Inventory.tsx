import { useAtomValue, useAtom } from 'jotai'
import { inventoryAtom, activeSlotAtom } from '../atoms/gameAtoms'
import { ITEM_DEFS } from '../game/items/itemDefs'

export default function Inventory() {
  const inventory = useAtomValue(inventoryAtom)
  const [activeSlot, setActiveSlot] = useAtom(activeSlotAtom)

  return (
    <div className="inventory-bar">
      {([0, 1, 2] as const).map(i => {
        const item = inventory[i]
        const def = item ? ITEM_DEFS[item.type] : null
        const hasBattery = item?.batteryRemaining !== undefined
        const batteryPct = hasBattery
          ? Math.round((item!.batteryRemaining! / (ITEM_DEFS[item!.type].batteryMax ?? 1)) * 100)
          : null

        return (
          <div
            key={i}
            className={`inventory-slot${activeSlot === i ? ' active' : ''}`}
            onClick={() => setActiveSlot(i)}
            title={def ? `${def.name} — ${def.description}` : 'Пусто'}
          >
            <span className="slot-number">{i + 1}</span>
            {def ? (
              <>
                <span className="slot-icon">{def.icon}</span>
                <span className="slot-name">{def.name}</span>
                {hasBattery && (
                  <span className="slot-battery">{batteryPct}%</span>
                )}
              </>
            ) : (
              <span style={{ fontSize: 18, color: '#333' }}>—</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
