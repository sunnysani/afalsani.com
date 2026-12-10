import { useEffect } from 'react'
import { Nav } from '@components/Nav'
import { Hero } from '@components/Hero'
import { About } from '@components/About'
import { Experience } from '@components/Experience'
import { Projects } from '@components/Projects'
import { Contact, Footer } from '@components/Contact'

export default function App() {
  // The production page is prerendered, so the browser resolves deep links
  // like /#work on its own. In dev the sections only exist after React
  // renders, so re-run the fragment scroll if the page is still at the top.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id && window.scrollY === 0) document.getElementById(id)?.scrollIntoView()
  }, [])

  return (
    <>
      <a href="#about" className="skip-link">
        Skip to content
      </a>
      <Nav />
      <main>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
