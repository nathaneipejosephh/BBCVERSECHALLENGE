'use client'

import { motion } from 'framer-motion'
import { Users, BookOpen, Target, Trophy } from 'lucide-react'
import { useApp } from '@/lib/store'

export function ProgressDashboard() {
  const { members, verses, records, churchGoal, selectVerse } = useApp()

  // Calculate stats
  const totalMembers = members.length

  const totalVersesMemoized = new Set(
    members.flatMap(m => m.passedVerses.map(pv => pv.verseId))
  ).size

  const averageAccuracy = members.length > 0
    ? (members.reduce((sum, m) => {
        const memberAccuracy = m.passedVerses.length > 0
          ? m.passedVerses.reduce((acc, pv) => acc + pv.accuracyScore, 0) / m.passedVerses.length
          : 0
        return sum + memberAccuracy
      }, 0) / members.length)
    : 0

  const goalProgress = churchGoal.targetVerses > 0
    ? (churchGoal.completedVerses / churchGoal.targetVerses) * 100
    : 0

  const stats = [
    {
      title: 'Total Members',
      value: totalMembers,
      icon: Users,
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      title: 'Verses Memorized',
      value: totalVersesMemoized,
      icon: BookOpen,
      gradient: 'from-emerald-500 to-emerald-600',
    },
    {
      title: 'Avg Accuracy',
      value: `${averageAccuracy.toFixed(1)}%`,
      icon: Target,
      gradient: 'from-amber-500 to-amber-600',
    },
    {
      title: 'Goal Progress',
      value: `${goalProgress.toFixed(0)}%`,
      icon: Trophy,
      gradient: 'from-purple-500 to-purple-600',
    },
  ]

  // Get member passed verses for comparison
  const memberPassedVerseIds = new Map<string, Set<string>>()
  members.forEach(m => {
    memberPassedVerseIds.set(
      m.id,
      new Set(m.passedVerses.map(pv => pv.verseId))
    )
  })

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  }

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.title}
              variants={itemVariants}
              className={`bg-gradient-to-br ${stat.gradient} p-6 rounded-lg text-white shadow-lg`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium opacity-90">{stat.title}</p>
                  <p className="text-3xl font-bold mt-2">{stat.value}</p>
                </div>
                <Icon className="w-12 h-12 opacity-30" />
              </div>
            </motion.div>
          )
        })}
      </motion.div>

      {/* Verses Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {verses.map((verse) => {
          // Get members who passed this verse
          const membersPassed = members.filter(m =>
            m.passedVerses.some(pv => pv.verseId === verse.id)
          )

          const passPercentage = members.length > 0
            ? (membersPassed.length / members.length) * 100
            : 0

          const statusColor = passPercentage > 50
            ? 'bg-emerald-500'
            : passPercentage > 25
              ? 'bg-amber-500'
              : 'bg-slate-500'

          const verseText = verse.versions.KJV || ''
          const truncatedText = verseText.substring(0, 50) + (verseText.length > 50 ? '...' : '')

          return (
            <motion.button
              key={verse.id}
              variants={itemVariants}
              onClick={() => selectVerse(verse)}
              className="text-left bg-white dark:bg-slate-800 rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {verse.reference}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                    {truncatedText}
                  </p>
                </div>
                <div className={`w-3 h-3 rounded-full ${statusColor} flex-shrink-0 ml-2 mt-1`} />
              </div>

              <div className="flex items-center gap-2 mt-4">
                <div className="flex -space-x-2">
                  {membersPassed.slice(0, 3).map(member => (
                    <img
                      key={member.id}
                      src={member.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}`}
                      alt={member.name}
                      className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-800"
                    />
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {membersPassed.length}/{members.length} passed
                </p>
              </div>
            </motion.button>
          )
        })}
      </motion.div>
    </div>
  )
}
