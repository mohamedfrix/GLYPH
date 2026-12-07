"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import ModelDetailsModal from "@/components/ModelDetailsModal";
import { presetSpec, specFromArchitecture, type ModelSpec } from "@/lib/model-specs";
import type { ModelArchitecture } from "@/lib/model-format";

type Detail = {
  id: string;
  name: string;
  preset: string;
  params: number;
  dataset_size: number;
  accuracy: number;
  created_at: string;
  user_name?: string;
  architecture?: string | null;
  weights?: string | null;
};

export default function ModelDetailsButton({ modelId }: { modelId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [spec, setSpec] = useState<ModelSpec | null>(null);
  const [loading, setLoading] = useState(false);

  async function show() {
    if (open) {
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/models/${encodeURIComponent(modelId)}?weights=0`);
      if (!response.ok) throw new Error("model");
      const data = (await response.json()) as { model: Detail };
      const model = data.model;
      let next: ModelSpec;
      try {
        const architecture = JSON.parse(model.architecture ?? "") as ModelArchitecture;
        next = specFromArchitecture(architecture, 20);
      } catch {
        next =
          model.preset === "seedling" || model.preset === "lab" || model.preset === "wide"
            ? presetSpec(model.preset)
            : presetSpec("lab");
      }
      setDetail(model);
      setSpec(next);
      setOpen(true);
    } catch {
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button type="button" className="model-details-btn" onClick={show} disabled={loading} style={{ fontSize: 12, fontWeight: 800 }}>
        {loading ? "…" : t("modelCard.details")}
      </button>
      {open && spec ? (
        <ModelDetailsModal
          spec={spec}
          name={detail?.name}
          owner={detail?.user_name}
          accuracy={detail?.accuracy}
          params={detail?.params}
          datasetSize={detail?.dataset_size}
          created={detail?.created_at}
          weightsReady={Boolean(detail?.weights && detail?.architecture)}
          modelId={modelId}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
