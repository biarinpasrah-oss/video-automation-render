import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Clip, SubtitleCue, Timeline } from "./types";

const dbToGain = (db: number) => Math.pow(10, db / 20);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ClipLayer: React.FC<{
  clip: Clip;
  nominalFrames: number;
  fadeInFrames: number;
  amount: number;
}> = ({ clip, nominalFrames, fadeInFrames, amount }) => {
  const frame = useCurrentFrame();
  const p = Math.min(1, frame / Math.max(1, nominalFrames));
  let scale = 1;
  let tx = 0;
  const pan = (amount / 2) * 100 * 0.9; // persen lebar, aman agar tidak ada tepi kosong
  switch (clip.motion) {
    case "zoom_in":
      scale = 1 + amount * p;
      break;
    case "zoom_out":
      scale = 1 + amount - amount * p;
      break;
    case "pan_left":
      scale = 1 + amount;
      tx = interpolate(p, [0, 1], [pan, -pan]);
      break;
    case "pan_right":
      scale = 1 + amount;
      tx = interpolate(p, [0, 1], [-pan, pan]);
      break;
    default:
      break;
  }
  const opacity =
    fadeInFrames > 0 ? interpolate(frame, [0, fadeInFrames], [0, 1], clamp) : 1;
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      <Img
        src={staticFile(clip.src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translateX(${tx}%) scale(${scale})`,
        }}
      />
    </AbsoluteFill>
  );
};

const TextOverlay: React.FC<{
  text: string;
  durationFrames: number;
  sizeFrac: number;
  yFrac: number;
}> = ({ text, durationFrames, sizeFrac, yFrac }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const edge = Math.max(2, Math.round(fps * 0.15));
  const opacity = interpolate(
    frame,
    [0, edge, Math.max(edge + 1, durationFrames - edge), durationFrames],
    [0, 1, 1, 0],
    clamp
  );
  const lift = interpolate(frame, [0, edge], [height * 0.012, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "center",
        opacity,
        transform: `translateY(${lift}px)`,
      }}
    >
      <div
        style={{
          marginTop: height * yFrac,
          fontFamily: "'Arial Black', Arial, Helvetica, sans-serif",
          fontWeight: 900,
          fontSize: height * sizeFrac,
          color: "white",
          textAlign: "center",
          WebkitTextStroke: `${Math.max(2, height * 0.005)}px rgba(0,0,0,0.9)`,
          paintOrder: "stroke fill",
          textShadow: "0 4px 14px rgba(0,0,0,0.5)",
          padding: "0 6%",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const Subtitle: React.FC<{ cue: SubtitleCue; sizeFrac: number }> = ({ cue, sizeFrac }) => {
  const { height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center" }}>
      <div
        style={{
          marginBottom: height * 0.05,
          fontFamily: "Arial, Helvetica, sans-serif",
          fontSize: height * sizeFrac,
          color: "white",
          textAlign: "center",
          padding: "0 8%",
          WebkitTextStroke: `${Math.max(2, height * 0.004)}px black`,
          paintOrder: "stroke fill",
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};

export const Main: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const f = (s: number) => Math.round(s * fps);
  const total = Math.max(1, f(timeline.duration));
  const fadeOut = f(timeline.outro?.fade_out ?? 0.5);
  const amount = timeline.style?.zoom_amount ?? 0.1;
  const textSize = timeline.style?.text_size ?? 0.065;
  const textY = timeline.style?.text_y ?? 0.72;
  const subSize = (timeline.style?.subtitle_size ?? 16) / 288; // skala setara ffmpeg/ASS
  const clips = timeline.clips;

  const master = (absFrame: number) =>
    fadeOut > 0
      ? interpolate(absFrame, [total - fadeOut, total], [1, 0], clamp)
      : 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "black",
        opacity: fadeOut > 0 ? interpolate(frame, [total - fadeOut, total], [1, 0], clamp) : 1,
      }}
    >
      {clips.map((clip, i) => {
        const startF = f(clip.start);
        const nextStartF = i + 1 < clips.length ? f(clips[i + 1].start) : f(clip.end);
        const next = clips[i + 1];
        const tail =
          next && next.transition_in.type === "crossfade"
            ? Math.max(1, f(next.transition_in.duration))
            : 0;
        const nominal = Math.max(1, nextStartF - startF);
        const fadeIn =
          clip.transition_in.type === "crossfade"
            ? Math.max(1, f(clip.transition_in.duration))
            : 0;
        return (
          <Sequence key={`c${clip.index}`} from={startF} durationInFrames={nominal + tail}>
            <ClipLayer
              clip={clip}
              nominalFrames={nominal + tail}
              fadeInFrames={fadeIn}
              amount={amount}
            />
          </Sequence>
        );
      })}

      {clips.map((clip) =>
        clip.text_overlay ? (
          <Sequence
            key={`t${clip.index}`}
            from={f(clip.text_overlay.start)}
            durationInFrames={Math.max(1, f(clip.text_overlay.end) - f(clip.text_overlay.start))}
          >
            <TextOverlay
              text={clip.text_overlay.text}
              durationFrames={Math.max(1, f(clip.text_overlay.end) - f(clip.text_overlay.start))}
              sizeFrac={textSize}
              yFrac={textY}
            />
          </Sequence>
        ) : null
      )}

      {timeline.subtitle_cues.map((cue, i) => (
        <Sequence
          key={`s${i}`}
          from={f(cue.start)}
          durationInFrames={Math.max(1, f(cue.end) - f(cue.start))}
        >
          <Subtitle cue={cue} sizeFrac={subSize} />
        </Sequence>
      ))}

      <Audio src={staticFile(timeline.audio.src)} volume={(fr) => master(fr)} />

      {timeline.sfx.map((s, j) => {
        const from = f(s.at);
        const gain = dbToGain(s.volume_db ?? -15);
        const hasUntil = typeof s.until === "number" && s.until > s.at;
        const len = hasUntil ? Math.max(1, f((s.until as number) - s.at)) : undefined;
        const fin = f(s.fade_in ?? (hasUntil ? 0.3 : 0));
        const fout = f(s.fade_out ?? (hasUntil ? 0.5 : 0));
        return (
          <Sequence key={`x${j}`} from={from} durationInFrames={len}>
            <Audio
              src={staticFile(s.src)}
              loop={hasUntil}
              volume={(fr) => {
                let v = gain;
                if (fin > 0) v *= interpolate(fr, [0, fin], [0, 1], clamp);
                if (hasUntil && fout > 0 && len) {
                  v *= interpolate(fr, [len - fout, len], [1, 0], clamp);
                }
                return v * master(from + fr);
              }}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
