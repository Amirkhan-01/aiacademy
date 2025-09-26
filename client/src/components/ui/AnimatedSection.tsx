import React, { useRef, useEffect, useState } from 'react'
import { motion, useInView, useAnimation, Variants } from 'framer-motion'

interface AnimatedSectionProps {
  children: React.ReactNode
  className?: string
  animation?: 'fadeIn' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scale' | 'rotate'
  delay?: number
  duration?: number
  threshold?: number
  once?: boolean
  stagger?: number
}

const animations: Record<string, Variants> = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 }
  },
  slideUp: {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0 }
  },
  slideDown: {
    hidden: { opacity: 0, y: -50 },
    visible: { opacity: 1, y: 0 }
  },
  slideLeft: {
    hidden: { opacity: 0, x: 50 },
    visible: { opacity: 1, x: 0 }
  },
  slideRight: {
    hidden: { opacity: 0, x: -50 },
    visible: { opacity: 1, x: 0 }
  },
  scale: {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1 }
  },
  rotate: {
    hidden: { opacity: 0, rotate: -10 },
    visible: { opacity: 1, rotate: 0 }
  }
}

const AnimatedSection: React.FC<AnimatedSectionProps> = ({
  children,
  className = '',
  animation = 'fadeIn',
  delay = 0,
  duration = 0.6,
  once = true,
  stagger = 0
}) => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once })
  const controls = useAnimation()
  const [hasAnimated, setHasAnimated] = useState(false)

  useEffect(() => {
    if (isInView && (!hasAnimated || !once)) {
      controls.start('visible')
      if (once) setHasAnimated(true)
    } else if (!isInView && !once) {
      controls.start('hidden')
    }
  }, [isInView, controls, hasAnimated, once])

  const variants = animations[animation]

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={controls}
      variants={variants}
      transition={{
        duration,
        delay,
        ease: "easeOut",
        staggerChildren: stagger
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Staggered children component for list animations
interface AnimatedListProps {
  children: React.ReactNode
  className?: string
  stagger?: number
  animation?: 'fadeIn' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scale'
}

export const AnimatedList: React.FC<AnimatedListProps> = ({
  children,
  className = '',
  stagger = 0.1,
  animation = 'slideUp'
}) => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger
      }
    }
  }

  const itemVariants = animations[animation]

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={containerVariants}
      className={className}
    >
      {React.Children.map(children, (child, index) => (
        <motion.div key={index} variants={itemVariants}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  )
}

// Parallax component for scroll-based animations
interface ParallaxProps {
  children: React.ReactNode
  className?: string
  offset?: number
  speed?: number
}

export const Parallax: React.FC<ParallaxProps> = ({
  children,
  className = '',
  speed = 0.5
}) => {
  const [scrollY, setScrollY] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      if (ref.current) {
        const scrolled = window.scrollY
        const rate = scrolled * speed
        setScrollY(rate)
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [speed])

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{
          transform: `translateY(${scrollY}px)`
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}

// Hover animation component
interface HoverAnimationProps {
  children: React.ReactNode
  className?: string
  scale?: number
  rotate?: number
  lift?: number
}

export const HoverAnimation: React.FC<HoverAnimationProps> = ({
  children,
  className = '',
  scale = 1.05,
  rotate = 0,
  lift = 0
}) => {
  return (
    <motion.div
      className={className}
      whileHover={{
        scale,
        rotate,
        y: -lift,
        transition: { duration: 0.2 }
      }}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.div>
  )
}

export default AnimatedSection