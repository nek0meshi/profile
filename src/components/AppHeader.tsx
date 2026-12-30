import { useEffect, useId, useState } from 'react'
import styles from './AppHeader.module.css'

const links = [
  { href: '#about', label: 'ABOUT' },
  { href: '#history', label: 'HISTORY' },
  { href: '#skills', label: 'SKILLS' },
  { href: '#links', label: 'LINKS' },
  { href: '#photos', label: 'PHOTOS' },
]

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(' ')

export default function AppHeader() {
  const [showNavModal, setShowNavModal] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const navModalId = useId()

  useEffect(() => {
    const onScroll = () => {
      const hero = document.querySelector('.hero-image')

      if (!hero) {
        return
      }

      setIsScrolled(window.scrollY > hero.clientHeight - 50)
    }

    window.addEventListener('scroll', onScroll)

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!showNavModal) {
      return
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNavModal(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showNavModal])

  return (
    <header
      className={cx(
        styles.header,
        isScrolled && styles.scrolled,
        'fixed w-full',
      )}
    >
      <div className={cx(styles.headerWrap, 'mx-auto text-white relative')}>
        <ul
          className={cx(
            'flex flex-row gap-4 justify-end items-center',
            styles.headerContent,
            styles.headerLinks,
          )}
        >
          {links.map((link) => (
            <li key={link.label}>
              <a
                className={cx(styles.headerLinkA, 'text-white')}
                href={link.href}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <nav
          className={cx(
            'flex flex-row justify-end items-center',
            styles.headerContent,
            styles.hamburgerWrap,
            showNavModal && styles.showModal,
          )}
        >
          <button
            type="button"
            className={styles.hamburger}
            aria-label="メニュー"
            aria-expanded={showNavModal}
            aria-controls={navModalId}
            onClick={() => setShowNavModal(!showNavModal)}
          >
            <span className={styles.hamburgerBar} />
            <span className={styles.hamburgerBar} />
            <span className={styles.hamburgerBar} />
          </button>
        </nav>
      </div>
      {/* 背景をクリックすると閉じる。キーボードでは Esc で閉じる */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 背景のクリックで閉じるだけ */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: キーボードでは Esc で閉じる */}
      <div
        className={cx(
          styles.navModal,
          showNavModal && styles.show,
          'flex justify-center items-center',
        )}
        id={navModalId}
        // 閉じている間は、中のリンクにフォーカスが移らないようにする
        inert={!showNavModal}
        onClick={() => setShowNavModal(false)}
      >
        <ul className={cx(styles.navList, 'flex flex-col justify-between')}>
          {links.map((link) => (
            <li key={link.label}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
