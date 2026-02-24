'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Member } from '@/types'
import { useApp } from '@/lib/store'

export function MemberSearch() {
  const { members, showCommandPalette, setShowCommandPalette, selectMember } = useApp()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const filteredMembers = members.filter(member =>
    member.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  useEffect(() => {
    setSelectedIndex(0)
  }, [searchQuery])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!showCommandPalette) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex(prev =>
            prev < filteredMembers.length - 1 ? prev + 1 : prev
          )
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex(prev => (prev > 0 ? prev - 1 : prev))
          break
        case 'Enter':
          e.preventDefault()
          if (filteredMembers[selectedIndex]) {
            selectMember(filteredMembers[selectedIndex])
            setShowCommandPalette(false)
            setSearchQuery('')
          }
          break
        case 'Escape':
          e.preventDefault()
          setShowCommandPalette(false)
          setSearchQuery('')
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCommandPalette, filteredMembers, selectedIndex, selectMember, setShowCommandPalette])

  return (
    <AnimatePresence>
      {showCommandPalette && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20"
          onClick={() => setShowCommandPalette(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="relative w-full max-w-md mx-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="absolute inset-0 bg-white/20 backdrop-blur-xl rounded-2xl" />

            <div className="relative p-6 space-y-4">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-white/50 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Results */}
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((member, index) => (
                    <motion.button
                      key={member.id}
                      onClick={() => {
                        selectMember(member)
                        setShowCommandPalette(false)
                        setSearchQuery('')
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                        index === selectedIndex
                          ? 'bg-blue-500/30 text-blue-900'
                          : 'hover:bg-white/20 text-gray-700'
                      }`}
                      whileHover={{ x: 4 }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{member.name}</p>
                          <p className="text-sm opacity-75">
                            {member.passedVerses.length} verses · {member.totalPoints} points
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-gray-500">
                    No members found
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="text-xs text-gray-500 space-y-1">
                <p>↑↓ Navigate • Enter Select • Esc Close</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
