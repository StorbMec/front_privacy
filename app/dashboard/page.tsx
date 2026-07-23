"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Home,
  Search,
  MessageCircle,
  ShoppingBag,
  Bell,
  User,
  LogOut,
  ImageIcon,
  VideoIcon,
  Download,
  MessageSquare,
  Folder,
  X,
  Loader2,
  FileDown,
  CheckCircle,
  AlertCircle,
} from "lucide-react"
import { Checkbox } from "@/components/checkbox"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

interface Profile {
  profileName: string
  nickname: string
  name?: string
  avatar?: string
  cover?: string
  images?: number
  videos?: number
  userId?: number
  total?: number
}

interface DownloadStatus {
  download_id: string
  status: string
  progress: number
  total: number
  message: string
  download_url?: string
  timestamp: number
  profile_name: string
  actions: string[]
  media_types: string[]
  failed_count?: number
  failed_details?: Array<{
    item_id: string
    error: string
    type: string
  }>
  success_count?: number
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("profiles")
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null)
  const [showMediaTypeSelection, setShowMediaTypeSelection] = useState(false)
  const [selectedActions, setSelectedActions] = useState<string[]>([])
  const [selectedMediaTypes, setSelectedMediaTypes] = useState<string[]>([])
  const [activeDownloads, setActiveDownloads] = useState<DownloadStatus[]>([])
  const [completedDownloads, setCompletedDownloads] = useState<DownloadStatus[]>([])
  const [showDownloadsPanel, setShowDownloadsPanel] = useState(false)

  const getProxiedImageUrl = (imageUrl: string | undefined) => {
    if (!imageUrl) return undefined
    return `http://localhost:5000/proxy_image?url=${encodeURIComponent(imageUrl)}`
  }

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setIsLoading(true)
        setError("")

        const token = localStorage.getItem("token_v2")

        if (!token) {
          setError("Token não encontrado. Faça login novamente.")
          return
        }

        const response = await fetch(`http://localhost:5000/profiles`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        const data = await response.json()

        if (data.success && data.profiles) {
          const profilesWithInfo = await Promise.all(
            data.profiles.map(async (profile: Profile) => {
              try {
                const infoResponse = await fetch(
                  `http://localhost:5000/profile_info?profile_name=${profile.profileName}`,
                  {
                    method: "GET",
                    headers: {
                      Authorization: `Bearer ${token}`,
                      "Content-Type": "application/json",
                    },
                  },
                )

                const infoData = await infoResponse.json()

                if (infoData.success && infoData.profile_info) {
                  return {
                    ...profile,
                    name: infoData.profile_info.name,
                    avatar: infoData.profile_info.avatar,
                    cover: infoData.profile_info.cover,
                    images: infoData.profile_info.images,
                    videos: infoData.profile_info.videos,
                    userId: infoData.profile_info.userId,
                    total: infoData.profile_info.total,
                  }
                }

                return profile
              } catch (err) {
                console.error(`Error fetching info for ${profile.profileName}:`, err)
                return profile
              }
            }),
          )

          setProfiles(profilesWithInfo)
        } else {
          setError(data.error || "Erro ao carregar perfis")
        }
      } catch (err) {
        console.error("Error fetching profiles:", err)
        setError("Erro ao conectar com o servidor")
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfiles()

    const savedDownloads = localStorage.getItem("privacy_downloads")
    if (savedDownloads) {
      const downloads = JSON.parse(savedDownloads)
      const active = downloads.filter((d: DownloadStatus) =>
        d.status === "processing" || d.status === "downloading"
      )
      const completed = downloads.filter((d: DownloadStatus) =>
        d.status === "completed" || d.status === "error"
      )
      setActiveDownloads(active)
      setCompletedDownloads(completed)
    }
  }, [])

  useEffect(() => {
    const allDownloads = [...activeDownloads, ...completedDownloads]
    localStorage.setItem("privacy_downloads", JSON.stringify(allDownloads))
  }, [activeDownloads, completedDownloads])

  const handleProfileSelect = (profile: Profile) => {
    setSelectedProfile(profile)
    setIsModalOpen(true)
    setShowMediaTypeSelection(false)
    setSelectedActions([])
    setSelectedMediaTypes([])
  }

  const toggleActionSelect = (action: string) => {
    setSelectedActions((prev) => {
      if (action === "download_all") {
        if (prev.includes("download_all")) {
          return []
        } else {
          return ["profile_media", "purchased_media", "chat_media", "download_all"]
        }
      } else {
        const newSelection = prev.includes(action)
          ? prev.filter((a) => a !== action)
          : [...prev, action]

        const otherActions = ["profile_media", "purchased_media", "chat_media"]
        const allOtherSelected = otherActions.every(a => newSelection.includes(a))

        if (allOtherSelected && !newSelection.includes("download_all")) {
          return [...newSelection, "download_all"]
        } else if (!allOtherSelected && newSelection.includes("download_all")) {
          return newSelection.filter(a => a !== "download_all")
        }

        return newSelection
      }
    })
  }

  const toggleMediaTypeSelect = (mediaType: string) => {
    setSelectedMediaTypes((prev) => {
      if (mediaType === "3") {
        if (prev.includes("3")) {
          return []
        } else {
          return ["1", "2", "3"]
        }
      } else {
        const newSelection = prev.includes(mediaType)
          ? prev.filter((m) => m !== mediaType)
          : [...prev, mediaType]

        const otherMediaTypes = ["1", "2"]
        const allOtherSelected = otherMediaTypes.every(m => newSelection.includes(m))

        if (allOtherSelected && !newSelection.includes("3")) {
          return [...newSelection, "3"]
        } else if (!allOtherSelected && newSelection.includes("3")) {
          return newSelection.filter(m => m !== "3")
        }

        return newSelection
      }
    })
  }

  const handleContinue = () => {
    if (selectedActions.length > 0) {
      setShowMediaTypeSelection(true)
    }
  }

  const handleDownload = async () => {
    if (!selectedProfile || selectedActions.length === 0 || selectedMediaTypes.length === 0) {
      return
    }

    const token = localStorage.getItem("token_v2")
    const userId = "user_" + Math.random().toString(36).substr(2, 9)

    let mainAction = "1"
    if (selectedActions.includes("download_all")) {
      mainAction = "4"
    } else if (selectedActions.includes("purchased_media") && selectedActions.includes("chat_media")) {
      mainAction = "4"
    } else if (selectedActions.includes("purchased_media")) {
      mainAction = "2"
    } else if (selectedActions.includes("chat_media")) {
      mainAction = "3"
    }

    let mediaType = "3"
    if (selectedMediaTypes.includes("1") && !selectedMediaTypes.includes("2")) {
      mediaType = "1"
    } else if (selectedMediaTypes.includes("2") && !selectedMediaTypes.includes("1")) {
      mediaType = "2"
    }

    try {
      const response = await fetch("http://localhost:5000/start_download", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile_name: selectedProfile.profileName,
          media_type: mediaType,
          action: mainAction,
          user_id: userId
        }),
      })

      const data = await response.json()

      if (data.success) {
        const newDownload: DownloadStatus = {
          download_id: data.download_id,
          status: "processing",
          progress: 0,
          total: 0,
          message: "Iniciando download...",
          timestamp: Date.now(),
          profile_name: selectedProfile.profileName,
          actions: [...selectedActions],
          media_types: [...selectedMediaTypes]
        }

        setActiveDownloads(prev => [...prev, newDownload])

        startDownloadStatusCheck(data.download_id)

        setShowDownloadsPanel(true)

        setIsModalOpen(false)
        setShowMediaTypeSelection(false)
        setSelectedActions([])
        setSelectedMediaTypes([])
      } else {
        alert("Erro ao iniciar download: " + (data.error || "Erro desconhecido"))
      }
    } catch (err) {
      console.error("Erro ao iniciar download:", err)
      alert("Erro ao conectar com o servidor")
    }
  }

  const startDownloadStatusCheck = (downloadId: string) => {
    const checkInterval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:5000/download_status/${downloadId}`)

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const data = await response.json()

        if (data.success) {
          setActiveDownloads(prev => {
            const updated = prev.map(download =>
              download.download_id === downloadId
                ? {
                  ...download,
                  status: data.status,
                  progress: data.progress,
                  total: data.total,
                  message: data.message,
                  download_url: data.download_url,
                  failed_count: data.failed_count,
                  failed_details: data.failed_details,
                  success_count: data.success_count
                }
                : download
            )

            const completed = updated.filter(d =>
              d.status === "completed" || d.status === "error"
            )
            const stillActive = updated.filter(d =>
              d.status === "processing" || d.status === "downloading"
            )

            if (completed.length > 0) {
              setCompletedDownloads(prev => [...prev, ...completed])
              setActiveDownloads(stillActive)
            } else {
              setActiveDownloads(updated)
            }

            return stillActive
          })

          if (data.status === "completed" || data.status === "error") {
            clearInterval(checkInterval)

            console.log(`Download ${downloadId} finalizado:`, {
              status: data.status,
              progress: data.progress,
              total: data.total,
              success_count: data.success_count,
              failed_count: data.failed_count,
              failed_details: data.failed_details
            })
          }
        }
      } catch (err) {
        console.error("Error checking download status:", err)
        clearInterval(checkInterval)
      }
    }, 2000)

    return checkInterval
  }

  const handleDownloadFile = (downloadUrl: string, profileName: string) => {
    const link = document.createElement('a')
    link.href = `http://localhost:5000${downloadUrl}`
    link.download = `privacy_${profileName}_${Date.now()}.zip`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const removeDownload = (downloadId: string) => {
    setActiveDownloads(prev => prev.filter(d => d.download_id !== downloadId))
    setCompletedDownloads(prev => prev.filter(d => d.download_id !== downloadId))
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case "profile_media": return <Download className="h-3 w-3" />
      case "purchased_media": return <ShoppingBag className="h-3 w-3" />
      case "chat_media": return <MessageSquare className="h-3 w-3" />
      case "download_all": return <Folder className="h-3 w-3" />
      default: return <Download className="h-3 w-3" />
    }
  }

  const getActionLabel = (action: string) => {
    switch (action) {
      case "profile_media": return "Perfil"
      case "purchased_media": return "Compras"
      case "chat_media": return "Chat"
      case "download_all": return "Tudo"
      default: return action
    }
  }

  const getMediaTypeLabel = (type: string) => {
    switch (type) {
      case "1": return "Fotos"
      case "2": return "Vídeos"
      case "3": return "Ambos"
      default: return type
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "processing": return "text-blue-500"
      case "downloading": return "text-[#f6842c]"
      case "completed": return "text-green-500"
      case "error": return "text-red-500"
      default: return "text-gray-500"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "processing": return <Loader2 className="h-4 w-4 animate-spin" />
      case "downloading": return <Loader2 className="h-4 w-4 animate-spin" />
      case "completed": return <CheckCircle className="h-4 w-4" />
      case "error": return <AlertCircle className="h-4 w-4" />
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-50 border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Image
              src="https://privacy.com.br/assets/v10/images/logo-black.svg"
              alt="Privacy Logo"
              width={120}
              height={30}
              className="h-8 w-auto"
            />
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setShowDownloadsPanel(true)}
            >
              <FileDown className="h-5 w-5" />
              {activeDownloads.length > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#f6842c]" />
              )}
            </Button>
            <Avatar className="h-9 w-9 cursor-pointer border-2 border-[#f6842c]">
              <AvatarImage src="/abstract-geometric-shapes.png" />
              <AvatarFallback>G</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="sticky top-16 h-[calc(100vh-4rem)] w-64 border-r bg-white p-4">
          <nav className="space-y-2">
            <Button
              variant={activeTab === "profiles" ? "secondary" : "ghost"}
              className={`w-full justify-start ${activeTab === "profiles" ? "bg-[#F4EEE5] text-[#f6842c]" : ""}`}
              onClick={() => setActiveTab("profiles")}
            >
              <Home className="mr-3 h-5 w-5" />
              Perfis
            </Button>
            <Button
              variant={activeTab === "explore" ? "secondary" : "ghost"}
              className={`w-full justify-start ${activeTab === "explore" ? "bg-[#F4EEE5] text-[#f6842c]" : ""}`}
              onClick={() => setActiveTab("explore")}
            >
              <Search className="mr-3 h-5 w-5" />
              Explorar
            </Button>
            <Button
              variant={activeTab === "messages" ? "secondary" : "ghost"}
              className={`w-full justify-start ${activeTab === "messages" ? "bg-[#F4EEE5] text-[#f6842c]" : ""}`}
              onClick={() => setActiveTab("messages")}
            >
              <MessageCircle className="mr-3 h-5 w-5" />
              Mensagens
            </Button>
            <Button
              variant={activeTab === "downloads" ? "secondary" : "ghost"}
              className={`w-full justify-start ${activeTab === "downloads" ? "bg-[#F4EEE5] text-[#f6842c]" : ""}`}
              onClick={() => {
                setActiveTab("downloads")
                setShowDownloadsPanel(true)
              }}
            >
              <FileDown className="mr-3 h-5 w-5" />
              Downloads
              {activeDownloads.length > 0 && (
                <Badge className="ml-2 bg-[#f6842c] text-white px-2 py-0 h-5">
                  {activeDownloads.length}
                </Badge>
              )}
            </Button>
            <Button
              variant={activeTab === "profile" ? "secondary" : "ghost"}
              className={`w-full justify-start ${activeTab === "profile" ? "bg-[#F4EEE5] text-[#f6842c]" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              <User className="mr-3 h-5 w-5" />
              Meu Perfil
            </Button>

            <div className="pt-4 mt-4 border-t">
              <Button
                variant="ghost"
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={() => {
                  localStorage.removeItem("token_v2")
                  localStorage.removeItem("token_v1")
                  localStorage.removeItem("privacy_downloads")
                  window.location.href = "/"
                }}
              >
                <LogOut className="mr-3 h-5 w-5" />
                Sair
              </Button>
            </div>
          </nav>
        </aside>

        <main className="flex-1">
          <div className="p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Perfis Disponíveis</h1>
              <p className="text-sm text-gray-500 mt-1">
                {isLoading ? "Carregando..." : `${profiles.length} perfis encontrados`}
              </p>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <svg
                  className="w-10 h-10 animate-spin text-[#f6842c]"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            ) : error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
                <p className="text-red-800">{error}</p>
              </div>
            ) : profiles.length === 0 ? (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
                <p className="text-gray-600">Nenhum perfil encontrado</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profiles.map((profile, index) => (
                  <Card key={`profile-${profile.userId || profile.profileName || index}`} className="py-0 overflow-hidden border shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative h-48 bg-gradient-to-br from-[#F4EEE5] to-[#FBF6F0] overflow-hidden rounded-t-lg">
                      {profile.cover ? (
                        <img
                          src={getProxiedImageUrl(profile.cover) || "/placeholder.svg"}
                          alt={`${profile.name} cover`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-6xl font-bold text-[#f6842c] opacity-20">
                            {profile.profileName[0].toUpperCase()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <div className="flex items-start gap-3 mb-4">
                        <Avatar className="h-12 w-12 border-2 border-white -mt-6 relative z-10 bg-[#f6842c]">
                          {profile.avatar ? (
                            <AvatarImage
                              src={getProxiedImageUrl(profile.avatar) || "/placeholder.svg"}
                              alt={profile.name}
                            />
                          ) : null}
                          <AvatarFallback className="bg-[#f6842c] text-white">
                            {profile.profileName[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0 pt-1">
                          <h3 className="font-semibold text-gray-900 -mt-6 truncate">
                            {profile.name || profile.profileName}
                          </h3>
                          <p className="text-sm text-gray-500">@{profile.nickname}</p>
                        </div>
                      </div>

                      {(profile.images !== undefined || profile.videos !== undefined) && (
                        <div className="flex items-center justify-center gap-6 mb-4 py-1.5 px-3 bg-[#F4EEE5] rounded-lg">
                          {profile.images !== undefined && (
                            <div className="flex items-center gap-1.5">
                              <ImageIcon className="h-4 w-4 text-[#f6842c]" />
                              <span className="font-medium text-gray-700">{profile.images}</span>
                            </div>
                          )}
                          {profile.videos !== undefined && (
                            <div className="flex items-center gap-1.5">
                              <VideoIcon className="h-4 w-4 text-[#f6842c]" />
                              <span className="font-medium text-gray-700">{profile.videos}</span>
                            </div>
                          )}

                          {(profile.total !== undefined && profile !== undefined) && (
                            <div className="flex items-center gap-1.5">
                              <Folder className="h-4 w-4 text-[#f6842c]" />
                              <span className="font-medium text-gray-700">
                                {profile.total}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <Button
                        className="w-full bg-[#f6842c] text-white hover:bg-[#e57520]"
                        onClick={() => handleProfileSelect(profile)}
                      >
                        Selecionar Perfil
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <div className={`fixed inset-0 bg-black/50 z-50 transition-opacity ${showDownloadsPanel ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className={`fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl transform transition-transform ${showDownloadsPanel ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="h-full flex flex-col">
            <div className="border-b p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Downloads</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowDownloadsPanel(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {activeDownloads.length === 0 && completedDownloads.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                  <FileDown className="h-12 w-12 mb-4" />
                  <p className="text-center">Nenhum download em andamento</p>
                </div>
              ) : (
                <>
                  {activeDownloads.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-sm font-medium text-gray-700 mb-3">Em Andamento</h3>
                      <div className="space-y-3">
                        {activeDownloads.map((download) => (
                          <Card key={`active-${download.download_id}`} className="p-3 border">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`${getStatusColor(download.status)}`}>
                                    {getStatusIcon(download.status)}
                                  </span>
                                  <span className="text-sm font-medium truncate">
                                    {download.profile_name}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500">{download.message}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => removeDownload(download.download_id)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>

                            <div className="space-y-2">
                              <Progress
                                value={download.total > 0 ? (download.progress / download.total) * 100 : 0}
                                className="h-1"
                              />
                              <div className="flex justify-between text-xs text-gray-500">
                                <span>{download.progress} de {download.total}</span>
                                <span>{Math.round((download.progress / download.total) * 100)}%</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1 mt-2">
                              {download.actions.map((action) => (
                                <Badge key={`${download.download_id}-action-${action}`} variant="outline" className="text-xs">
                                  {getActionIcon(action)}
                                  <span className="ml-1">{getActionLabel(action)}</span>
                                </Badge>
                              ))}
                              {download.media_types.map((type) => (
                                <Badge key={`${download.download_id}-media-${type}`} variant="outline" className="text-xs">
                                  {type === "1" ? <ImageIcon className="h-3 w-3" /> :
                                    type === "2" ? <VideoIcon className="h-3 w-3" /> :
                                      <Folder className="h-3 w-3" />}
                                  <span className="ml-1">{getMediaTypeLabel(type)}</span>
                                </Badge>
                              ))}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {completedDownloads.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-3">Concluídos</h3>
                      <div className="space-y-3">
                        {completedDownloads.slice().reverse().map((download, index) => (
                          <Card key={`completed-${download.download_id}-${index}`} className="p-3 border">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`${getStatusColor(download.status)}`}>
                                    {getStatusIcon(download.status)}
                                  </span>
                                  <span className="text-sm font-medium truncate">
                                    {download.profile_name}
                                  </span>
                                </div>
                                <p className={`text-xs ${download.status === 'error' ? 'text-red-500' : 'text-gray-500'}`}>
                                  {download.message}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => removeDownload(download.download_id)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>

                            <div className="flex flex-wrap gap-1 mb-2">
                              {download.actions.map((action) => (
                                <Badge key={`${download.download_id}-action-${action}`} variant="outline" className="text-xs">
                                  {getActionIcon(action)}
                                  <span className="ml-1">{getActionLabel(action)}</span>
                                </Badge>
                              ))}
                              {download.media_types.map((type) => (
                                <Badge key={`${download.download_id}-media-${type}`} variant="outline" className="text-xs">
                                  {type === "1" ? <ImageIcon className="h-3 w-3" /> :
                                    type === "2" ? <VideoIcon className="h-3 w-3" /> :
                                      <Folder className="h-3 w-3" />}
                                  <span className="ml-1">{getMediaTypeLabel(type)}</span>
                                </Badge>
                              ))}
                            </div>

                            {download.status === 'completed' && download.download_url && (
                              <Button
                                size="sm"
                                className="w-full bg-[#f6842c] text-white hover:bg-[#e57520]"
                                onClick={() => handleDownloadFile(download.download_url!, download.profile_name)}
                              >
                                <Download className="h-3 w-3 mr-2" />
                                Baixar ZIP
                              </Button>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="border-t p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Downloads ativos: {activeDownloads.length}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActiveDownloads([])
                    setCompletedDownloads([])
                    localStorage.removeItem("privacy_downloads")
                  }}
                >
                  Limpar tudo
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {showMediaTypeSelection
                ? "Selecionar Tipo de Mídia"
                : `Ações - ${selectedProfile?.name || selectedProfile?.nickname}`}
            </DialogTitle>
            <DialogDescription>
              {showMediaTypeSelection ? "Escolha os tipos de mídia para download" : "Selecione uma ou mais ações"}
            </DialogDescription>
          </DialogHeader>

          {!showMediaTypeSelection ? (
            <div className="space-y-4 py-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="download_all"
                    checked={selectedActions.includes("download_all")}
                    onCheckedChange={() => toggleActionSelect("download_all")}
                    className="mt-1"
                  />
                  <Label htmlFor="download_all" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <Folder className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Baixar tudo</div>
                        <div className="text-xs text-muted-foreground">Todo o conteúdo disponível</div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="profile_media"
                    checked={selectedActions.includes("profile_media")}
                    onCheckedChange={() => toggleActionSelect("profile_media")}
                    className="mt-1"
                  />
                  <Label htmlFor="profile_media" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <Download className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Baixar mídias do perfil</div>
                        <div className="text-xs text-muted-foreground">Download de posts públicos</div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="purchased_media"
                    checked={selectedActions.includes("purchased_media")}
                    onCheckedChange={() => toggleActionSelect("purchased_media")}
                    className="mt-1"
                  />
                  <Label htmlFor="purchased_media" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <ShoppingBag className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Baixar mídias compradas</div>
                        <div className="text-xs text-muted-foreground">Conteúdo pago adquirido</div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="chat_media"
                    checked={selectedActions.includes("chat_media")}
                    onCheckedChange={() => toggleActionSelect("chat_media")}
                    className="mt-1"
                  />
                  <Label htmlFor="chat_media" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <MessageSquare className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Baixar mídias do chat</div>
                        <div className="text-xs text-muted-foreground">Mensagens privadas</div>
                      </div>
                    </div>
                  </Label>
                </div>

              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="ghost"
                  className="flex-1 hover:bg-red-50 hover:text-red-600"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  className="flex-1 bg-[#f6842c] text-white hover:bg-[#e57520] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleContinue}
                  disabled={selectedActions.length === 0}
                >
                  Continuar
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="all_media"
                    checked={selectedMediaTypes.includes("3")}
                    onCheckedChange={() => toggleMediaTypeSelect("3")}
                    className="mt-1"
                  />
                  <Label htmlFor="all_media" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <Folder className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Todos</div>
                        <div className="text-xs text-muted-foreground">Fotos e vídeos</div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="photos"
                    checked={selectedMediaTypes.includes("1")}
                    onCheckedChange={() => toggleMediaTypeSelect("1")}
                    className="mt-1"
                  />
                  <Label htmlFor="photos" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <ImageIcon className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Fotos</div>
                        <div className="text-xs text-muted-foreground">Apenas imagens</div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-[#F4EEE5] transition-colors">
                  <Checkbox
                    id="videos"
                    checked={selectedMediaTypes.includes("2")}
                    onCheckedChange={() => toggleMediaTypeSelect("2")}
                    className="mt-1"
                  />
                  <Label htmlFor="videos" className="flex-1 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <VideoIcon className="h-5 w-5 text-[#f6842c] mt-0.5" />
                      <div>
                        <div className="font-semibold">Vídeos</div>
                        <div className="text-xs text-muted-foreground">Apenas vídeos</div>
                      </div>
                    </div>
                  </Label>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="ghost"
                  className="flex-1 hover:bg-gray-100"
                  onClick={() => setShowMediaTypeSelection(false)}
                >
                  Voltar
                </Button>
                <Button
                  className="flex-1 bg-[#f6842c] text-white hover:bg-[#e57520] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleDownload}
                  disabled={selectedMediaTypes.length === 0}
                >
                  Iniciar Download
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}