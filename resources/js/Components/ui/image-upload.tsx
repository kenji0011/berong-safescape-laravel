'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Button } from '@/Components/ui/button'
import {
  Upload,
  Check,
  RotateCcw,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
} from 'lucide-react'
import Cropper, { type Area } from 'react-easy-crop'
import { getCroppedImg } from '@/lib/cropImage'
import { Slider } from '@/Components/ui/slider'

interface ImageUploadProps {
  onUploadComplete: (url: string) => void
  title?: string
  description?: string
  overlayTitle?: string
  overlayAlt?: string
  enableCropping?: boolean
  aspect?: number
  minWidth?: number
  minHeight?: number
  maxOutputWidth?: number
  maxOutputHeight?: number
  recommendedResolution?: string
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024

export function ImageUpload({
  onUploadComplete,
  title = 'Carousel Image',
  description = 'Upload image for the hero carousel',
  overlayTitle,
  overlayAlt,
  enableCropping = true,
  aspect = 16 / 9,
  minWidth = 1280,
  minHeight = 720,
  maxOutputWidth = 1920,
  maxOutputHeight = 1080,
  recommendedResolution,
}: ImageUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploadUrl, setUploadUrl] = useState<string>('')
  const [isUploading, setIsUploading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageDimensions, setImageDimensions] = useState<{ w: number; h: number } | null>(null)

  // Cropper State
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [showOverlayPreview, setShowOverlayPreview] = useState(true)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const resetCropState = useCallback(() => {
    setCrop({ x: 0, y: 0 })
    setZoom(1)
  }, [])

  const processFile = useCallback((selectedFile?: File) => {
    if (!selectedFile) return

    if (!selectedFile.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).')
      return
    }
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setError('Image is too large (maximum 15MB).')
      return
    }

    setError(null)
    const url = URL.createObjectURL(selectedFile)
    const img = new window.Image()
    img.onload = () => {
      setImageDimensions({ w: img.naturalWidth, h: img.naturalHeight })
      setFile(selectedFile)
      setPreviewUrl(url)
      setUploadUrl('')
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      setCroppedAreaPixels(null)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setError('Could not read that image file. Try another image.')
    }
    img.src = url
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) processFile(selectedFile)
    // Clear input value so selecting the same file again still triggers onChange
    e.target.value = ''
  }

  const onCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const adjustZoom = (delta: number) => {
    setZoom((prev) => Math.min(3, Math.max(1, Math.round((prev + delta) * 100) / 100)))
  }

  const handleUpload = async () => {
    if (!file || !previewUrl) return
    if (enableCropping && !croppedAreaPixels) return

    setIsUploading(true)
    setError(null)

    try {
      let fileToUpload: File | Blob = file

      if (enableCropping && croppedAreaPixels) {
        const croppedFile = await getCroppedImg(previewUrl, croppedAreaPixels, {
          maxWidth: maxOutputWidth,
          maxHeight: maxOutputHeight,
          quality: 0.9,
        })
        if (!croppedFile) {
          throw new Error('Could not crop image')
        }
        fileToUpload = croppedFile
      }

      const formData = new FormData()
      formData.append('file', fileToUpload)

      const response = await axios.post('/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setUploadUrl(response.data.url)
      onUploadComplete(response.data.url)
    } catch (err: any) {
      if (err?.response?.status === 413) {
        setError('File is too large for the server. Try a smaller image.')
      } else {
        setError(err?.response?.data?.message || err.message || 'Upload failed')
      }
    } finally {
      setIsUploading(false)
    }
  }

  const reset = () => {
    setFile(null)
    setPreviewUrl(null)
    setUploadUrl('')
    setError(null)
    setImageDimensions(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // Compute live exported pixel resolution (reflects current zoom/crop, capped at maxOutputWidth x maxOutputHeight)
  const liveOutputDimensions = (() => {
    if (enableCropping && croppedAreaPixels && !uploadUrl) {
      const scale = Math.min(
        1,
        maxOutputWidth / croppedAreaPixels.width,
        maxOutputHeight / croppedAreaPixels.height,
      )
      return {
        w: Math.round(croppedAreaPixels.width * scale),
        h: Math.round(croppedAreaPixels.height * scale),
      }
    }
    return imageDimensions
  })()

  const isLowRes =
    !!liveOutputDimensions &&
    (liveOutputDimensions.w < minWidth || liveOutputDimensions.h < minHeight)

  const hasCropChanges = zoom > 1.005 || Math.abs(crop.x) > 1 || Math.abs(crop.y) > 1

  return (
    <div className="rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 bg-[#fffdf9] dark:bg-slate-900 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] overflow-hidden transition-all h-full flex flex-col p-6 sm:p-7 gap-5">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 p-2 sm:p-2.5 rounded-xl shrink-0">
            <Upload className="h-5 w-5 text-[#d60000]" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {description}
            </p>
            {recommendedResolution && (
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">
                Target: {recommendedResolution}
              </p>
            )}
          </div>
        </div>

        {/* Live Output Resolution Badge */}
        {liveOutputDimensions && (
          <div
            title={
              isLowRes
                ? `Output is below ${minWidth}×${minHeight}px — zoom out or use a higher-res image`
                : 'Crisp HD carousel output'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold tabular-nums shrink-0 border ${
              isLowRes
                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
            }`}
          >
            {isLowRes ? (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />
            )}
            <span>
              {liveOutputDimensions.w} × {liveOutputDimensions.h}
            </span>
          </div>
        )}
      </div>

      {/* Main Content / Upload Area */}
      <div className="flex-1 flex flex-col">
        {error && (
          <div className="mb-3 px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="relative flex-1 min-h-[250px] sm:min-h-[280px]">
          {!(previewUrl || uploadUrl) ? (
            <div
              className={`absolute inset-0 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3.5 cursor-pointer transition-all duration-200 group/upload p-6 ${
                isDragOver
                  ? 'border-[#ff4b3e] bg-rose-50/60 dark:bg-rose-950/20 scale-[0.995]'
                  : 'border-[#d6cfc2] dark:border-slate-700 bg-[#f7f5f0]/70 dark:bg-slate-800/35 hover:bg-[#f2efe9] dark:hover:bg-slate-800/60 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragOver(true)
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragOver(false)
                processFile(e.dataTransfer.files[0])
              }}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
              <div className="p-4 bg-[#fffdf9] dark:bg-slate-800 rounded-2xl text-slate-400 group-hover/upload:text-[#d60000] group-hover/upload:scale-105 transition-all duration-200 shadow-sm border border-[#e6e1d6] dark:border-slate-700">
                <Upload className="h-7 w-7" strokeWidth={2.5} />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                  Click or drag image to upload
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                  Max 15MB · JPG, PNG, or WebP{enableCropping ? ' · Locked 16:9 carousel frame' : ''}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full gap-3.5">
              {/* 16:9 Cropper Frame matching HeroCarouselClient */}
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-[#e6e1d6] dark:border-slate-700 bg-slate-950 shadow-md">
                {uploadUrl ? (
                  <img src={uploadUrl} className="w-full h-full object-cover" alt="Uploaded preview" />
                ) : enableCropping ? (
                  <div className="absolute inset-0">
                    <Cropper
                      image={previewUrl!}
                      crop={crop}
                      zoom={zoom}
                      aspect={aspect}
                      restrictPosition
                      showGrid
                      onCropChange={setCrop}
                      onCropComplete={onCropComplete}
                      onZoomChange={setZoom}
                      classes={{
                        containerClassName: 'rounded-2xl',
                        cropAreaClassName:
                          '!border-2 !border-white/85 rounded-xl shadow-[0_0_0_9999em_rgba(2,6,23,0.72)]',
                      }}
                    />

                    {/* Live Carousel Text & Gradient Overlay Preview (non-blocking) */}
                    {showOverlayPreview && (
                      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end items-start p-4 sm:p-5 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent">
                        <span className="text-white font-black text-sm sm:text-base leading-tight drop-shadow-md line-clamp-1">
                          {overlayTitle?.trim() || 'Carousel Slide Title'}
                        </span>
                        {(overlayAlt?.trim() || !overlayTitle?.trim()) && (
                          <span className="text-slate-200/90 text-[11px] font-medium mt-0.5 line-clamp-1 drop-shadow">
                            {overlayAlt?.trim() || 'Subtitle / caption sits here on the live dashboard'}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Subtle 16:9 Aspect Indicator */}
                    <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md bg-slate-950/65 text-white/90 text-[10px] font-extrabold tracking-wider">
                      16:9
                    </div>
                  </div>
                ) : (
                  <img src={previewUrl!} className="w-full h-full object-contain" alt="Preview" />
                )}

                {uploadUrl && (
                  <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center">
                    <div className="bg-[#fffdf9] dark:bg-slate-900 px-5 py-2.5 rounded-full flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-extrabold shadow-xl border border-emerald-200/60 dark:border-emerald-800/60 text-xs sm:text-sm">
                      <Check className="h-4 w-4" strokeWidth={3} />
                      <span>Uploaded &amp; Ready</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Crisp Cupertino Cropper Controls */}
              {!uploadUrl && enableCropping && (
                <div className="flex flex-wrap items-center gap-2.5 bg-[#f7f5f0] dark:bg-slate-800/75 px-3.5 py-2.5 rounded-xl border border-[#e6e1d6] dark:border-slate-700">
                  <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                    <button
                      type="button"
                      onClick={() => adjustZoom(-0.15)}
                      disabled={zoom <= 1}
                      aria-label="Zoom out"
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#e6e1d6]/70 dark:hover:bg-slate-700 disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                    >
                      <ZoomOut className="h-4 w-4" />
                    </button>
                    <Slider
                      value={[zoom]}
                      min={1}
                      max={3}
                      step={0.01}
                      onValueChange={(vals) => setZoom(vals[0])}
                      aria-label="Crop zoom level"
                      className="w-full"
                    />
                    <button
                      type="button"
                      onClick={() => adjustZoom(0.15)}
                      disabled={zoom >= 3}
                      aria-label="Zoom in"
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#e6e1d6]/70 dark:hover:bg-slate-700 disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 tabular-nums w-9 text-right shrink-0">
                      {zoom.toFixed(1)}×
                    </span>
                  </div>

                  <div className="hidden sm:block w-px h-5 bg-[#e6e1d6] dark:bg-slate-700 shrink-0" />

                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowOverlayPreview((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        showOverlayPreview
                          ? 'bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900'
                          : 'bg-[#fffdf9] dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 border border-[#e6e1d6] dark:border-slate-600'
                      }`}
                      title="Preview how the carousel title overlays on the image"
                    >
                      {showOverlayPreview ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={resetCropState}
                      disabled={!hasCropChanges}
                      aria-label="Reset crop position and zoom"
                      title="Reset crop"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#fffdf9] dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 border border-[#e6e1d6] dark:border-slate-600 hover:bg-[#ece7dc] dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {!uploadUrl ? (
                <div className="flex items-center justify-end gap-2.5 mt-auto pt-1 w-full">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={reset}
                    disabled={isUploading}
                    className="flex-1 sm:flex-initial bg-[#f2efe9] dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold px-5 h-10 rounded-xl text-xs shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#0f172a] hover:bg-[#e6e1d6] dark:hover:bg-slate-700 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleUpload}
                    disabled={isUploading}
                    className="flex-1 sm:flex-initial bg-[#d60000] hover:bg-red-600 text-white font-black px-6 h-10 rounded-xl text-xs shadow-[0_3px_0_#991b1b] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                  >
                    {isUploading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Uploading...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-1.5">
                        <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
                        {enableCropping ? 'Apply & Upload' : 'Upload Image'}
                      </span>
                    )}
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={reset}
                  className="w-full rounded-xl h-10 text-slate-600 dark:text-slate-300 hover:bg-[#f2efe9] dark:hover:bg-slate-800 font-bold text-xs cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Replace Image
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
