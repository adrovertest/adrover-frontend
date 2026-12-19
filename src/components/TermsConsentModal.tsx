import { useEffect, useRef, useState } from "react";
import {
  CLIENT_TERMS_SECTIONS,
  CLIENT_TERMS_TITLE,
} from "../data/clientTerms";

type TermsConsentModalProps = {
  open: boolean;
  onAgree: () => void;
  onDisagree: () => void;
};

export function TermsConsentModal({
  open,
  onAgree,
  onDisagree,
}: TermsConsentModalProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 16) {
      setScrolledToBottom(true);
    }
  };

  useEffect(() => {
    if (!open) {
      setScrolledToBottom(false);
      return;
    }
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = 0;
      checkScroll();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={CLIENT_TERMS_TITLE}
      style={{ zIndex: 1000 }}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: "720px",
          width: "92vw",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dashboard-panel-heading" style={{ marginBottom: 0 }}>
          <h3>{CLIENT_TERMS_TITLE}</h3>
        </div>

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          style={{
            maxHeight: "55vh",
            overflowY: "auto",
            padding: "14px 16px",
            border: "1px solid var(--line, #e2e8f0)",
            borderRadius: "8px",
            background: "var(--surface, #fafafa)",
            fontSize: "0.92rem",
            lineHeight: 1.55,
          }}
        >
          {CLIENT_TERMS_SECTIONS.map((section, idx) => (
            <div key={idx} style={{ marginBottom: "16px" }}>
              {section.heading && (
                <h4 style={{ margin: "0 0 6px", fontSize: "0.98rem" }}>
                  {section.heading}
                </h4>
              )}
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={pIdx} style={{ margin: "0 0 8px" }}>
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
        </div>

        {!scrolledToBottom ? (
          <p className="muted-note" style={{ margin: 0, textAlign: "center" }}>
            Please scroll to the bottom of the Terms &amp; Conditions to
            continue.
          </p>
        ) : (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              className="button secondary small"
              onClick={onDisagree}
            >
              I don&apos;t Agree
            </button>
            <button
              type="button"
              className="button yellow small"
              onClick={onAgree}
            >
              Agree
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
