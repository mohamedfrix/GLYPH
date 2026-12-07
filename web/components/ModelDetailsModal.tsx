"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/I18nProvider";
import type { ModelSpec } from "@/lib/model-specs";

export default function ModelDetailsModal({
  spec,
  name,
  owner,
  accuracy,
  params,
  datasetSize,
  created,
  weightsReady,
  modelId,
  onClose,
}: {
  spec: ModelSpec;
  name?: string;
  owner?: string;
  accuracy?: number;
  params?: number;
  datasetSize?: number;
  created?: string;
  weightsReady?: boolean;
  modelId?: string;
  onClose: () => void;
}) {
  const t = useT();

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="model-modal" role="presentation" onMouseDown={onClose}>
      <div
        className="model-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("modelCard.architecture")}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
          <div>
            <p className="label">{t("modelCard.details")}</p>
            <h2 className="section-title" style={{ fontSize: 30, margin: 0 }}>{name ?? spec.name}</h2>
            {owner ? <p className="caption" style={{ margin: "4px 0 0" }}>{owner}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("modelCard.close")}>
            ×
          </button>
        </div>

        <div className="stat-grid" style={{ marginTop: 14, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {accuracy !== undefined ? (
            <div className="stat-card">
              <p className="label">{t("modelCard.accuracy")}</p>
              <div className="stat-value">{Math.round(accuracy * 100)}%</div>
            </div>
          ) : null}
          <div className="stat-card">
            <p className="label">{t("modelCard.params")}</p>
            <div className="stat-value">{(params ?? spec.params ?? 0).toLocaleString("en-US")}</div>
          </div>
          {datasetSize !== undefined ? (
            <div className="stat-card">
              <p className="label">{t("modelCard.dataset")}</p>
              <div className="stat-value">{datasetSize.toLocaleString("en-US")}</div>
            </div>
          ) : null}
          {created ? (
            <div className="stat-card">
              <p className="label">{t("modelCard.created")}</p>
              <div className="stat-value" style={{ fontSize: 18 }}>{new Date(created).toLocaleDateString()}</div>
            </div>
          ) : null}
        </div>

        <section style={{ marginTop: 16 }}>
          <h3 className="section-title" style={{ fontSize: 20 }}>{t("modelCard.layers")}</h3>
          <ol className="model-modal__layers">
            {spec.layers.map((layer, index) => (
              <li key={index}>
                {layer.type === "conv"
                  ? `Conv2D · ${layer.filters} filters · ${layer.kernel}×${layer.kernel} · ${layer.activation} · ${layer.padding}${layer.pool ? ` · ${layer.pool}` : ""}`
                  : layer.type === "dense"
                    ? `Dense · ${layer.units} units · ${layer.activation}`
                    : layer.type === "dropout"
                      ? `Dropout · ${Math.round(layer.rate * 100)}%`
                      : "Flatten"}
              </li>
            ))}
          </ol>
        </section>

        <section style={{ marginTop: 16 }}>
          <h3 className="section-title" style={{ fontSize: 20 }}>{t("modelCard.hyperparameters")}</h3>
          <div className="model-modal__hyper">
            <span>{t("modelCard.input")}</span><strong>{spec.input}</strong>
            <span>{t("modelCard.output")}</span><strong>{spec.output}</strong>
            <span>{t("modelCard.optimizer")}</span><strong>{spec.optimizer}</strong>
            <span>{t("modelCard.learningRate")}</span><strong>{spec.learningRate}</strong>
            <span>{t("modelCard.batchSize")}</span><strong>{spec.batch}</strong>
            <span>{t("modelCard.dropout")}</span><strong>{Math.round(spec.dropout * 100)}%</strong>
            <span>{t("modelCard.epochs")}</span><strong>{spec.epochs}</strong>
          </div>
        </section>

        <div className="row" style={{ marginTop: 18, gap: 10, flexWrap: "wrap" }}>
          {weightsReady !== undefined ? (
            <span className="chip">{weightsReady ? t("modelCard.weightsAvailable") : t("modelCard.weightsMissing")}</span>
          ) : null}
          {modelId ? (
            <Link className="btn btn--primary" href={`/app/models/${modelId}`}>
              {t("modelCard.openCard")}
            </Link>
          ) : null}
          <button type="button" className="btn" onClick={onClose}>{t("modelCard.close")}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
