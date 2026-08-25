// Partial mirror of danser-go's settings.json Recording section,
// patched at runtime via -sPatch. Every field is optional (patch
// semantics: only what's set here overrides the loaded profile).
// Add more top-level sections (Graphics, Skin, ...) here as this
// project starts overriding them too.

export interface DanserCrfVideoCodecSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly CRF?: number;
  readonly Profile?: string;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserNvencWithProfileSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly CQ?: number;
  readonly Profile?: string;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserNvencSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly CQ?: number;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserQsvWithProfileSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly Quality?: number;
  readonly Profile?: string;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserQsvSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly Quality?: number;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserAmfWithProfileSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly CQ?: number;
  readonly Profile?: string;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserAmfSettings {
  readonly RateControl?: string;
  readonly Bitrate?: string;
  readonly CQ?: number;
  readonly Preset?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserCustomCodecSettings {
  readonly CustomOptions?: string;
}

export interface DanserAacSettings {
  readonly Bitrate?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserAbrAudioCodecSettings {
  readonly RateControl?: string;
  readonly TargetBitrate?: string;
  readonly AdditionalOptions?: string;
}

export interface DanserFlacSettings {
  readonly CompressionLevel?: number;
  readonly AdditionalOptions?: string;
}

export type DanserVideoEncoder =
  | 'libx264'
  | 'libx265'
  | 'libsvtav1'
  | 'h264_nvenc'
  | 'hevc_nvenc'
  | 'av1_nvenc'
  | 'h264_qsv'
  | 'hevc_qsv'
  | 'h264_amf'
  | 'hevc_amf'
  | 'av1_amf'
  | 'custom';

export type DanserAudioCodec =
  | 'aac'
  | 'libmp3lame'
  | 'libopus'
  | 'flac'
  | 'customAudio';

export interface DanserMotionBlurSettings {
  readonly Enabled?: boolean;
  readonly OversampleMultiplier?: number;
  readonly BlendFrames?: number;
  readonly BlendFunctionID?: number;
  readonly GaussWeightsMult?: number;
}

export interface DanserRecordingSettings {
  readonly FrameWidth?: number;
  readonly FrameHeight?: number;
  readonly FPS?: number;
  readonly EncodingFPSCap?: number;
  readonly Encoder?: DanserVideoEncoder;
  readonly libx264?: DanserCrfVideoCodecSettings;
  readonly libx265?: DanserCrfVideoCodecSettings;
  readonly libsvtav1?: DanserCrfVideoCodecSettings;
  readonly h264_nvenc?: DanserNvencWithProfileSettings;
  readonly hevc_nvenc?: DanserNvencSettings;
  readonly av1_nvenc?: DanserNvencSettings;
  readonly h264_qsv?: DanserQsvWithProfileSettings;
  readonly hevc_qsv?: DanserQsvSettings;
  readonly h264_amf?: DanserAmfWithProfileSettings;
  readonly hevc_amf?: DanserAmfWithProfileSettings;
  readonly av1_amf?: DanserAmfSettings;
  readonly custom?: DanserCustomCodecSettings;
  readonly PixelFormat?: string;
  readonly Filters?: string;
  readonly AudioCodec?: DanserAudioCodec;
  readonly aac?: DanserAacSettings;
  readonly libmp3lame?: DanserAbrAudioCodecSettings;
  readonly libopus?: DanserAbrAudioCodecSettings;
  readonly flac?: DanserFlacSettings;
  readonly customAudio?: DanserCustomCodecSettings;
  readonly AudioFilters?: string;
  readonly OutputDir?: string;
  readonly Container?: string;
  readonly ShowFFmpegLogs?: boolean;
  readonly MotionBlur?: DanserMotionBlurSettings;
}

export interface DanserSettingsPatch {
  readonly Recording?: DanserRecordingSettings;
}
