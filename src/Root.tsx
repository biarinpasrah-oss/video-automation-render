import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { Main } from "./Main";
import type { Timeline } from "./types";

type Props = { timeline: Timeline };

const placeholder: Timeline = {
  project: "placeholder",
  resolution: { width: 1920, height: 1080 },
  fps: 30,
  duration: 1,
  audio: { src: "" },
  clips: [],
  sfx: [],
  subtitle_cues: [],
};

// Durasi, fps, dan ukuran video dibaca dari public/timeline.json
// (ditulis oleh tools/render.py).
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  const timeline = (await res.json()) as Timeline;
  return {
    durationInFrames: Math.max(1, Math.round(timeline.duration * timeline.fps)),
    fps: timeline.fps,
    width: timeline.resolution.width,
    height: timeline.resolution.height,
    props: { timeline },
  };
};

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    durationInFrames={30}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ timeline: placeholder }}
    calculateMetadata={calculateMetadata}
  />
);
