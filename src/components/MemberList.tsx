'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Loader2 } from 'lucide-react'
import { useApp } from '@/lib/store'
import { MemberCard } from './MemberCard'
import { Member } from '@/types'
import { v4 as uuidv4 } from 'uuid'

export function MemberList() {
  const { members, addMember } = useApp()
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<'points' | 'verses' | 'name'>('points')
  const [isAddingMember, setIsAddingMember] = useState(false)
  const [newMemberName, setNewMemberName] = useState('')

  // Filter members based on search
  const filteredMembers = useMemo(() => {
    return members.filter(member =>
      member.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [members, searchTerm])

  // Sort members
  const sortedMembers = useMemo(() => {
    const sorted = [...filteredMembers]
    switch (sortBy) {
      case 'points':
        sorted.sort((a, b) => b.totalPoints - a.totalPoints)
        break
      case 'verses':
        sorted.sort((a, b) => b.passedVerses.length - a.passedVerses.length)
        break
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
    }
    return sorted
  }, [filteredMembers, sortBy])

  const handleAddMember = async () => {
    if (!newMemberName.trim()) return

    const newMember: Member = {
      id: uuidv4(),
      name: newMemberName.trim(),
      totalPoints: 0,
      passedVerses: [],
      joinedDate: new Date().toISOString(),
    }

    setIsAddingMember(true)
    try {
      addMember(newMember)
      setNewMemberName('')
    } finally {
      setIsAddingMember(false)
    }
  }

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
      transition: { type: 'spring' as const, damping: 12, stiffness: 100 },
    },
    exit: { opacity: 0, y: -20 },
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Members</h1>
          <p className="text-gray-600 mt-1">Manage and track member progress</p>
        </div>

        {/* Search and Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as 'points' | 'verses' | 'name')}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="points">Sort by Points</option>
            <option value="verses">Sort by Verses</option>
            <option value="name">Sort by Name</option>
          </select>

          <button
            onClick={() => setIsAddingMember(!isAddingMember)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Add Member Form */}
      <AnimatePresence>
        {isAddingMember && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-3"
          >
            <h3 className="font-semibold text-gray-900">Add New Member</h3>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Member name..."
                value={newMemberName}
                onChange={e => setNewMemberName(e.target.value)}
                onKeyPress={e => {
                  if (e.key === 'Enter') {
                    handleAddMember()
                  }
                }}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                onClick={handleAddMember}
                disabled={!newMemberName.trim() || isAddingMember}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
              >
                {isAddingMember && <Loader2 className="w-4 h-4 animate-spin" />}
                Save
              </button>
              <button
                onClick={() => {
                  setIsAddingMember(false)
                  setNewMemberName('')
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Members Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <AnimatePresence>
          {sortedMembers.length > 0 ? (
            sortedMembers.map(member => (
              <motion.div key={member.id} variants={itemVariants}>
                <MemberCard member={member} isSelected={false} />
              </motion.div>
            ))
          ) : (
            <motion.div
              variants={itemVariants}
              className="col-span-full text-center py-12 text-gray-500"
            >
              <p>No members found. Add one to get started.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Stats Footer */}
      {sortedMembers.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200"
        >
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">{sortedMembers.length}</p>
              <p className="text-sm text-gray-600">Total Members</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {sortedMembers.reduce((sum, m) => sum + m.totalPoints, 0)}
              </p>
              <p className="text-sm text-gray-600">Total Points</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {sortedMembers.reduce((sum, m) => sum + m.passedVerses.length, 0)}
              </p>
              <p className="text-sm text-gray-600">Verses Memorized</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
