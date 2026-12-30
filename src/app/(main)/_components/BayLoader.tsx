import { Scan, Box } from "lucide-react";
export default function BayLoader({
  name,
  stage,
  progress,
}: {
  name: string;
  stage: string;
  progress?: number;
}) {
  return (
    <div className="bayLoader" role="status" aria-live="polite">
      <div className="reticle" aria-hidden>
        <Scan size={100} strokeWidth={0.5} />
        <Box size={38} strokeWidth={1} />
        <i />
      </div>
      <b>{name}</b>
      <div className="loadTrack" aria-hidden>
        <i
          style={progress === undefined ? undefined : { width: progress + "%" }}
        />
      </div>
      <small>
        {stage}
        {progress !== undefined && <span aria-hidden>{progress}%</span>}
      </small>
    </div>
  );
}
