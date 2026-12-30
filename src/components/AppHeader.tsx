import { useEffect, useState } from 'react'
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

const scrollLink = (href: string) => {
  const target = document.querySelector<HTMLElement>(href)

  if (!target) {
    return
  }

  window.scrollTo({
    top: target.offsetTop - 80,
    behavior: 'smooth',
  })
}

export default function AppHeader() {
  const [showNavModal, setShowNavModal] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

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
                onClick={() => scrollLink(link.href)}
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
          <a
            className={styles.hamburger}
            onClick={() => setShowNavModal(!showNavModal)}
          >
            <span className={styles.hamburgerBar} />
            <span className={styles.hamburgerBar} />
            <span className={styles.hamburgerBar} />
          </a>
        </nav>
      </div>
      <div
        className={cx(
          styles.navModal,
          showNavModal && styles.show,
          'flex justify-center items-center',
        )}
        onClick={() => setShowNavModal(false)}
      >
        <ul className={cx(styles.navList, 'flex flex-col justify-between')}>
          {links.map((link) => (
            <li key={link.label}>
              <a onClick={() => scrollLink(link.href)}>{link.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
