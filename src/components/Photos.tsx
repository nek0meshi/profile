import { useState } from 'react'
import styles from './Photos.module.css'

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(' ')

// v3 の LightBox は、閉じるときに 0.5 秒でフェードアウトする
const LEAVE_MS = 500

type Props = {
  base: string
  photos: string[]
}

export default function Photos({ base, photos }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)

  const hasPhoto = (val: number) => val >= 0 && val < photos.length
  const pathOf = (photo: string) => `${base}/photos/${photo}`

  const go = (val: number) => {
    const newVal = (selectedIndex ?? 0) + val

    if (!hasPhoto(newVal)) {
      return
    }

    setSelectedIndex(newVal)
  }

  const close = () => {
    setLeaving(true)
    setTimeout(() => {
      setSelectedIndex(null)
      setLeaving(false)
    }, LEAVE_MS)
  }

  return (
    <>
      <ul className="flex flex-row flex-wrap justify-between">
        {photos.map((photo, index) => (
          <li key={photo} className={styles.photoCard}>
            <img src={pathOf(photo)} onClick={() => setSelectedIndex(index)} />
          </li>
        ))}
      </ul>
      <div
        className={cx(
          styles.lightBox,
          leaving && styles.leaving,
          'flex flex-row justify-around items-center',
        )}
        style={{ display: selectedIndex === null ? 'none' : undefined }}
        onClick={close}
      >
        <button
          type="button"
          className={cx(
            styles.arrowButton,
            styles.leftArrow,
            selectedIndex !== null &&
              hasPhoto(selectedIndex - 1) &&
              styles.hasNext,
          )}
          onClick={(e) => {
            e.stopPropagation()
            go(-1)
          }}
        />
        {selectedIndex !== null && (
          <img
            className={styles.image}
            src={pathOf(photos[selectedIndex])}
            onClick={(e) => e.stopPropagation()}
          />
        )}
        <button
          type="button"
          className={cx(
            styles.arrowButton,
            styles.rightArrow,
            selectedIndex !== null &&
              hasPhoto(selectedIndex + 1) &&
              styles.hasNext,
          )}
          onClick={(e) => {
            e.stopPropagation()
            go(1)
          }}
        />
      </div>
    </>
  )
}
