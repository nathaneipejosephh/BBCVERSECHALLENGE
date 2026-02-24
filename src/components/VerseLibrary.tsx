'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, ChevronDown } from 'lucide-react'
import { useApp } from '@/lib/store'
import { BlurStudyTool } from './BlurStudyTool'
import { VersionPicker } from './VersionPicker'
import type { BibleVersion } from '@/types'

export function VerseLibrary() {
  const { verses, searchQuery, selectVerse } = useApp()
  const [selectedVersion, setSelectedVersion] = useState<BibleVersion>('KJV')
  const [expandedVerseId, setExpandedVerseId] = useState<string | null>(null)
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>('all')

  // Get unique books
  const uniqueBooks = useMemo(() => {
    return Array.from(new Set(verses.map(v => v.book))).sort()
  }, [verses])

  // Filter verses by search query and book
  const filteredVerses = useMemo(() => {
    return verses.filter(verse => {
      const matchesSearch = !searchQuery || 
        verse.reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (verse.versions[selectedVersion] || verse.versions.KJV || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase())

      const matchesBook = selectedBookFilter === 'all' || verse.book === selectedBookFilter

      return matchesSearch && matchesBook
    })
  }, [verses, searchQuery, selectedVersion, selectedBookFilter])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 },
    },
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Book Filter */}
        <div className="flex-1">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Filter by Book
          </label>
          <select
            value={selectedBookFilter}
            onChange={(e) => setSelectedBookFilter(e.target.value)}
            className="w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Books</option>
            {uniqueBooks.map(book => (
              <option key={book} value={book}>{book}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Verses Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-4"
      >
        <AnimatePresence mode="popLayout">
          {filteredVerses.length > 0 ? (
            filteredVerses.map((verse) => {
              const verseText = verse.versions[selectedVersion] || verse.versions.KJV || ''
              const isExpanded = expandedVerseId === verse.id

              return (
                <motion.div
                  key={verse.id}
                  variants={itemVariants}
                  layout
                  className="bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow overflow-hidden"
                >
                  <motion.button
                    onClick={() => setExpandedVerseId(isExpanded ? null : verse.id)}
                    className="w-full text-left p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                        {verse.reference}
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400 text-sm mt-2 line-clamp-2">
                        {verseText}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {Object.keys(verse.versions).map((version) => (
                          <span
                            key={version}
                            className={`text-xs px-2 py-1 rounded ${
                              version === selectedVersion
                                ? 'bg-blue-500 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {version}
                          </span>
                        ))}
                      </div>
                    </div>
                    <motion.div
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="ml-4 flex-shrink-0"
                    >
                      <ChevronDown className="w-5 h-5 text-slate-500" />
                    </motion.div>
                  </motion.button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-6 space-y-6"
                      >
                        {/* Version Picker */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Bible Version
                          </label>
                          <VersionPicker
                            value={selectedVersion.toLowerCase()}
                            onChange={(v) => setSelectedVersion(v.toUpperCase() as BibleVersion)}
                          />
                        </div>

                        {/* Blur Study Tool */}
                        <div>
                          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                            Study Tool
                          </h4>
                          <BlurStudyTool verse={verse} version={selectedVersion} />
                        </div>

                        {/* Action Button */}
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => selectVerse(verse)}
                          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                        >
                          Select for Recording
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })
          ) : (
            <motion.div
              variants={itemVariants}
              className="text-center py-12"
            >
              <Search className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-600 dark:text-slate-400">
                No verses found matching your search.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
