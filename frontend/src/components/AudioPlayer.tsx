'use client'

import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Download } from 'lucide-react'
import { getApiInstance } from '@/services/api'

interface AudioPlayerProps {
  callId: string
  filename?: string
}

export function AudioPlayer({ callId, filename }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  // Fetch recording with auth header and create blob URL
  useEffect(() => {
    let cancelled = false

    async function loadAudio() {
      try {
        setIsLoading(true)
        setError(null)
        const api = getApiInstance()
        const response = await api.get(`/recordings/${callId}/stream`, {
          responseType: 'blob',
        })
        if (cancelled) return
        const blob = new Blob([response.data], { type: 'audio/wav' })
        const url = URL.createObjectURL(blob)
        setBlobUrl(url)
      } catch (err: any) {
        if (!cancelled) {
          setError('Audio yuklab bo\'lmadi')
          setIsLoading(false)
        }
      }
    }

    loadAudio()

    return () => {
      cancelled = true
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [callId])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !blobUrl) return

    audio.src = blobUrl

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => {
      const d = audio.duration
      if (d && isFinite(d) && d > 0) {
        setDuration(d)
      }
      setIsLoading(false)
    }
    const handleEnded = () => setIsPlaying(false)
    const handleError = () => {
      setError('Audio o\'ynab bo\'lmadi')
      setIsLoading(false)
    }
    // durationchange — WAV fayllar uchun muhim (loadedmetadata da Infinity bo'lishi mumkin)
    const handleDurationChange = () => {
      const d = audio.duration
      if (d && isFinite(d) && d > 0) {
        setDuration(d)
      }
    }

    audio.addEventListener('timeupdate', updateTime)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('durationchange', handleDurationChange)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)

    return () => {
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('durationchange', handleDurationChange)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
    }
  }, [blobUrl])

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (audioRef.current && duration) {
      const rect = e.currentTarget.getBoundingClientRect()
      const percent = (e.clientX - rect.left) / rect.width
      audioRef.current.currentTime = percent * duration
    }
  }

  const handleDownload = () => {
    if (blobUrl) {
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = filename || `recording-${callId}.wav`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || !isFinite(seconds)) return '00:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 bg-red-50 rounded-lg p-3 text-sm text-red-600">
        {error}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-4">
      <audio ref={audioRef} />

      <button
        onClick={togglePlay}
        disabled={isLoading}
        className="flex-shrink-0 p-2 rounded-full bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? (
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : isPlaying ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
      </button>

      <div className="flex-1 flex items-center gap-2">
        <div
          onClick={handleProgressClick}
          className="flex-1 h-2 bg-gray-300 rounded-full cursor-pointer hover:bg-gray-400 transition-colors"
        >
          <div
            className="h-2 bg-primary-600 rounded-full transition-all"
            style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
          />
        </div>
        <span className="text-xs font-medium text-gray-600 whitespace-nowrap">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      <button
        onClick={handleDownload}
        disabled={!blobUrl}
        className="flex-shrink-0 p-2 text-gray-600 hover:text-primary-600 transition-colors disabled:opacity-50"
        title="Download"
      >
        <Download className="w-4 h-4" />
      </button>
    </div>
  )
}
