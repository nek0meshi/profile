import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import styles from './Photos.module.css'

export type Photo = {
  alt: string
  thumb: {
    src: string
    srcSet: string
    sizes: string
    width: number
    height: number
  }
  full: string
}

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(' ')

// 閉じるときに 0.5 秒でフェードアウトする（v3 と同じ）
const LEAVE_MS = 500

export default function Photos({ photos }: { photos: Photo[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)

  const hasPhoto = (val: number) => val >= 0 && val < photos.length
  const hasLeft = selectedIndex !== null && hasPhoto(selectedIndex - 1)
  const hasRight = selectedIndex !== null && hasPhoto(selectedIndex + 1)

  useEffect(() => {
    const dialog = dialogRef.current

    if (selectedIndex !== null && dialog && !dialog.open) {
      dialog.showModal()
      // 開いたときのフォーカスは、矢印のボタンではなくダイアログに置く
      dialog.focus()
    }
  }, [selectedIndex])

  const go = (val: number) => {
    const newVal = (selectedIndex ?? 0) + val

    if (!hasPhoto(newVal)) {
      return
    }

    setSelectedIndex(newVal)
  }

  const close = () => {
    if (leaving) {
      return
    }

    setLeaving(true)
    setTimeout(() => {
      dialogRef.current?.close()
      setSelectedIndex(null)
      setLeaving(false)
    }, LEAVE_MS)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      go(-1)
    } else if (e.key === 'ArrowRight') {
      go(1)
    }
  }

  const selected = selectedIndex === null ? null : photos[selectedIndex]

  return (
    <>
      <ul className="flex flex-row flex-wrap justify-between">
        {photos.map((photo, index) => (
          <li key={photo.thumb.src} className={styles.photoCard}>
            <button
              type="button"
              className={styles.thumbButton}
              // button の名前は aria-label になり、中の img の alt は読まれない。写真の中身が分かるよう alt を入れる
              aria-label={`${photo.alt}（${index + 1}/${photos.length}、拡大する）`}
              onClick={() => setSelectedIndex(index)}
            >
              <img
                src={photo.thumb.src}
                srcSet={photo.thumb.srcSet}
                sizes={photo.thumb.sizes}
                width={photo.thumb.width}
                height={photo.thumb.height}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
              />
            </button>
          </li>
        ))}
      </ul>
      {/* 写真の外（黒い部分）をクリックすると閉じる。キーボードでは Esc で閉じる（dialog の cancel） */}
      <dialog
        ref={dialogRef}
        className={cx(styles.lightBox, leaving && styles.leaving)}
        aria-label="写真"
        tabIndex={-1}
        onClick={close}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onKeyDown={onKeyDown}
      >
        <button
          type="button"
          className={cx(
            styles.arrowButton,
            styles.leftArrow,
            hasLeft && styles.hasNext,
          )}
          aria-label="前の写真"
          aria-disabled={!hasLeft}
          onClick={(e) => {
            e.stopPropagation()
            go(-1)
          }}
        />
        {selected && (
          // biome-ignore lint/a11y/useKeyWithClickEvents: 写真のクリックで閉じないよう止めるだけ。キーボードの操作はない
          <img
            className={styles.image}
            src={selected.full}
            alt={selected.alt}
            onClick={(e) => e.stopPropagation()}
          />
        )}
        <button
          type="button"
          className={cx(
            styles.arrowButton,
            styles.rightArrow,
            hasRight && styles.hasNext,
          )}
          aria-label="次の写真"
          aria-disabled={!hasRight}
          onClick={(e) => {
            e.stopPropagation()
            go(1)
          }}
        />
      </dialog>
    </>
  )
}
