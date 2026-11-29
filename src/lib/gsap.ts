// The one animation engine of the site. Import gsap from here so the plugins are always registered.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// On phones the address bar sliding in and out resizes the viewport; without this every scrub would be recomputed on each swipe and the page would jump.
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, useGSAP }
