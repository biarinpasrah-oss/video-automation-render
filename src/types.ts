export type Motion = "zoom_in" | "zoom_out" | "pan_left" | "pan_right" | "static";

export interface Clip {
  index: number;
  src: string;
  start: number;
  end: number;
  motion: Motion;
  transition_in: { type: "cut" | "crossfade"; duration: number };
  text_overlay?: { text: string; start: number; end: number } | null;
}

export interface Sfx {
  src: string;
  at: number;
  volume_db?: number;
  until?: number | null;
  fade_in?: number;
  fade_out?: number;
}

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

export interface Timeline {
  project: string;
  resolution: { width: number; height: number };
  fps: number;
  duration: number;
  audio: { src: string; duration?: number | null };
  style?: {
    zoom_amount?: number;
    text_size?: number;
    text_y?: number;
    subtitle_size?: number;
  };
  outro?: { fade_out?: number };
  clips: Clip[];
  sfx: Sfx[];
  subtitle_cues: SubtitleCue[];
}
