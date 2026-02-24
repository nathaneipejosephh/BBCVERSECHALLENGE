'use client'

import { motion } from 'framer-motion'
import { ChevronRight, Plus, Calendar } from 'lucide-react'
import { useState } from 'react'
import { Member } from '@/types'

interface MemberCardProps {
  member: Member
  isSelected?: boolean
  onClick?: () => void
}

export function MemberCard({ member, isSelected = false, onClick }: MemberCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <motion.div
      layout
      onClick={onClick}
      className={`cursor-pointer transition-all ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
    >
      <motion.div
        className={`p-4 rounded-xl border transition-colors ${
          isSelected
            ? 'bg-blue-50 border-blue-200'
            : 'bg-white border-gray-200 hover:border-gray-300'
        }`}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            {member.avatarUrl ? (
              <img
                src={member.avatarUrl}
                alt={member.name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                {member.name.charAt(0)}
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{member.name}</h3>
              <p className="text-sm text-gray-500">
                {member.totalPoints} points · {member.passedVerses.length} verses
              </p>
            </div>
          </div>

          <motion.button
            onClick={e => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            animate={{ rotate: isExpanded ? 90 : 0 }}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
          >
            <ChevronRight className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Expanded Content */}
        <motion.div
          initial={false}
          animate={{ height: isExpanded ? 'auto' : 0 }}
          exit={{ height: 0 }}
          className="overflow-hidden"
        >
          <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
            {/* Join Date */}
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600">
                Joined {new Date(member.joinedDate).toLocaleDateString()}
              </span>
            </div>

            {/* Passed Verses */}
            {member.passedVerses.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Memorized Verses</p>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {member.passedVerses.map(pv => (
                    <div
                      key={`${pv.verseId}-${pv.date}`}
                      className="text-sm bg-gray-50 p-2 rounded-lg"
                    >
                      <p className="font-medium text-gray-900">{pv.verseId}</p>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-500">{pv.versionUsed}</p>
                        <p className="text-xs font-semibold text-green-600">
                          {Math.round(pv.accuracyScore)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium">
                <Plus className="w-4 h-4" />
                Add Record
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
